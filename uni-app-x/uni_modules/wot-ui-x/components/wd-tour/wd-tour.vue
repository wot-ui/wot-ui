<template>
  <!--
    页面级固定引导层：直接子节点依次为四块真实遮罩、高亮开孔和提示容器。
    目标区域不被任何实心层覆盖；App 只依赖同层 z-index（0/1/2）。
  -->
  <view v-if="props.modelValue" :class="['wd-tour', props.customClass]" :style="rootStyle" @touchmove.stop.prevent="noop">
    <view class="wd-tour__mask" @click.stop="handleMask">
      <view v-for="block in maskBlocks" :key="block.key" class="wd-tour__mask-block" :style="block.style" />

      <view v-if="ownsMask" class="wd-tour__corner-mask" :style="cornerMaskStyle">
        <!-- #ifdef APP -->
        <view v-for="corner in maskCorners" :key="corner.key" class="wd-tour__corner" :style="corner.style">
          <view class="wd-tour__corner-ring" :style="corner.ringStyle" />
        </view>
        <!-- #endif -->
        <!-- #ifndef APP -->
        <view class="wd-tour__corner-shadow" :style="cornerShadowStyle" />
        <!-- #endif -->
      </view>
      <slot name="highlight" :elementInfo="highlightSlotStyle">
        <view class="wd-tour__highlight" :style="highlightStyle" />
      </slot>

      <view class="wd-tour__popover-wrapper" :style="popoverWrapperStyle">
        <view :id="popoverId" class="wd-tour__popover" :style="popoverStyle">
          <view class="wd-tour__info" :style="infoStyle">
            <slot name="content">
              <!-- #ifdef APP-ANDROID -->
              <rich-text class="wd-tour__rich-text" :style="richTextStyle" :nodes="stepContent" mode="native" />
              <!-- #endif -->
              <!-- #ifndef APP-ANDROID -->
              <rich-text class="wd-tour__rich-text" :style="richTextStyle" :nodes="stepContent" />
              <!-- #endif -->
            </slot>
          </view>

          <view v-if="props.showTourButtons" class="wd-tour__buttons" :style="buttonsStyle">
            <!-- 插槽内容由外层 view 接收点击；默认按钮使用 wd-button 的 click，外层只阻止冒泡。 -->
            <view v-if="currentIndex > 0" class="wd-tour__prev" @click.stop="handlePrevBySlot">
              <slot name="prev">
                <wd-button class="wd-tour__prev-default" size="mini" variant="text" :text="prevText" @click="handlePrev" />
              </slot>
            </view>

            <view class="wd-tour__skip" @click.stop="handleSkipBySlot">
              <slot name="skip">
                <wd-button class="wd-tour__skip-default" size="mini" variant="text" :text="skipText" @click="handleSkip" />
              </slot>
            </view>

            <view v-if="currentIndex !== props.steps.length - 1" class="wd-tour__next" @click.stop="handleNextBySlot">
              <slot name="next">
                <wd-button
                  class="wd-tour__next-default"
                  size="mini"
                  :text="`${nextText}(${currentIndex + 1}/${props.steps.length})`"
                  @click="handleNext"
                />
              </slot>
            </view>

            <view v-if="currentIndex === props.steps.length - 1" class="wd-tour__finish" @click.stop="handleFinishBySlot">
              <slot name="finish">
                <wd-button class="wd-tour__finish-default" size="mini" type="primary" :text="finishText" @click="handleFinish" />
              </slot>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import WdButton from '../wd-button/wd-button.vue'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTourTheme } from '../../styles/generated/theme-web-tour.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { tourTheme } from './theme.generated'
import { tourProps, type TourEmits, type TourExpose, type TourHighlightStyle, type TourStep } from './types'
import {
  clampTourPopover,
  createTourMaskBlocks,
  createTourPopoverTransform,
  createTourPopoverWrapperStyle,
  expandTourRect,
  isTourRectInTop,
  resolveTourPlacement,
  resolveTourScroll,
  tourStyleObjectToString,
  type TourPopoverSize,
  type TourRect,
  type TourViewport
} from './geometry'
import { createTourMeasure, readMenuButtonTop, readTourWindow, scrollTourPage } from './measure'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('tour')

defineOptions({
  name: 'wd-tour',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(tourProps)
const emit = defineEmits<TourEmits>()
const slots = useSlots()
const instance = getCurrentInstance()
const measurement = createTourMeasure()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTourTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTourTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(tourTheme, themeTokens)

/** 查询失败后的有界重试；页面尚未布局时不无限等待。 */
const MEASURE_RETRY_DELAYS = [32, 96]
const FRAME_DELAY = 16
const POPOVER_DELAY = 16
const POPOVER_MAX_PASS = 2

let popoverSeq = 0
const popoverId = `wd-tour-popover-${++popoverSeq}`

function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null
}

function toNumber(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const currentIndex = ref(props.current)
const elementInfo = ref<TourRect | null>(null)
const initialWindow = readTourWindow()
const viewport = ref<TourViewport>(initialWindow ? { width: initialWindow.width, height: initialWindow.height } : { width: 0, height: 0 })
const isElementInTop = ref(true)
const resolvedPlacement = ref<'top' | 'bottom' | 'left' | 'right'>('bottom')
const popoverSize = ref<TourPopoverSize | null>(null)
const popoverShift = ref({ x: 0, y: 0 })
const lastPopoverSize = ref<TourPopoverSize | null>(null)
const useAndroidMotion = (() => {
  let enabled = false
  // #ifdef APP-ANDROID
  enabled = true
  // #endif
  return enabled
})()

interface TourMotionFrame {
  hole: TourRect
  panelX: number
  panelY: number
}

const motionFrame = ref<TourMotionFrame | null>(null)
let motionRequest: number | undefined

let measureTimer: ReturnType<typeof setTimeout> | null = null
let popoverTimer: ReturnType<typeof setTimeout> | null = null
let suppressTimer: ReturnType<typeof setTimeout> | null = null
let measureToken = 0
let popoverToken = 0
let disposed = false
/** finish/skip 重置索引的同一次刷新不再发起新测量，避免缺失 skip 形成无限循环。 */
let suppressMeasure = false

const currentStep = computed<TourStep>(() => props.steps[currentIndex.value] || ({} as TourStep))
const stepPadding = computed(() => toNumber(isDefined(currentStep.value.padding) ? currentStep.value.padding : props.padding, 8))
const stepOffset = computed(() => toNumber(isDefined(currentStep.value.offset) ? currentStep.value.offset : props.offset, 20))
const durationMs = computed(() => Math.max(0, toNumber(props.duration, 300)))
const borderRadiusPx = computed(() => `${toNumber(props.borderRadius, 4)}px`)

const prevText = computed(() => (isDefined(props.prevText) ? props.prevText : translate('prev')))
const nextText = computed(() => (isDefined(props.nextText) ? props.nextText : translate('next')))
const skipText = computed(() => (isDefined(props.skipText) ? props.skipText : translate('skip')))
const finishText = computed(() => (isDefined(props.finishText) ? props.finishText : translate('finish')))

/** 只有微信提供胶囊区域公开查询；其他平台保持 0，不硬编码导航高度。 */
function resolveMenuTopOffset(): number {
  let value = 0
  // #ifdef MP-WEIXIN
  value = readMenuButtonTop() ?? 0
  // #endif
  return value
}

/** 旧版：自定义导航栏且未显式传 topSafetyOffset 时，微信读取胶囊顶部，其他平台为 0。 */
const topOffset = computed(() => {
  const explicit = toNumber(props.topSafetyOffset, 0)
  if (!props.customNav) return (readTourWindow()?.top ?? 0) + explicit
  if (explicit > 0) return explicit
  return resolveMenuTopOffset()
})

/** 正文默认值；原生 rich-text 的 nodes 不接受 undefined。 */
const stepContent = computed(() => currentStep.value.content || '')

const hole = computed<TourRect>(() =>
  elementInfo.value ? expandTourRect(elementInfo.value, stepPadding.value) : { top: 0, left: 0, width: 0, height: 0 }
)
const paintedHole = computed(() => motionFrame.value?.hole ?? hole.value)

// 提示框保留四向布局。使用视口坐标做位移，使上下切换也能跨越 top / bottom 属性。
const motionTarget = computed<TourMotionFrame | null>(() => {
  if (!useAndroidMotion || !props.modelValue || !elementInfo.value) return null
  const rect = hole.value
  const size = popoverSize.value ?? lastPopoverSize.value
  const halfWidth = (size?.width ?? 0) / 2
  const height = size?.height ?? 0
  const gap = stepOffset.value
  const side = resolvedPlacement.value
  let x = viewport.value.width / 2
  let y = rect.top + rect.height + gap
  if (side === 'top') y = rect.top - gap - height
  if (side === 'left' || side === 'right') {
    x = side === 'left' ? rect.left - gap - halfWidth : rect.left + rect.width + gap + halfWidth
    y = rect.top + (rect.height - height) / 2
  }
  return { hole: rect, panelX: x + popoverShift.value.x, panelY: y + popoverShift.value.y }
})

const motionOffset = computed(() => {
  const frame = motionFrame.value
  const target = motionTarget.value
  return frame && target ? { x: frame.panelX - target.panelX, y: frame.panelY - target.panelY } : { x: 0, y: 0 }
})

function cancelMotion() {
  // #ifdef APP-ANDROID
  if (motionRequest !== undefined) cancelAnimationFrame(motionRequest)
  // #endif
  motionRequest = undefined
}

watch(motionTarget, (target) => {
  cancelMotion()
  const from = motionFrame.value
  const duration = durationMs.value
  if (!target || !from || duration === 0) {
    motionFrame.value = target
    return
  }
  const { top, left, width, height } = target.hole
  if (
    top === from.hole.top &&
    left === from.hole.left &&
    width === from.hole.width &&
    height === from.hole.height &&
    target.panelX === from.panelX &&
    target.panelY === from.panelY
  ) {
    return
  }
  // #ifdef APP-ANDROID
  let start: number | undefined
  const draw = (timestamp: number) => {
    if (start === undefined) start = timestamp
    const progress = Math.max(0, Math.min(1, (timestamp - start) / duration))
    if (progress === 1) {
      motionFrame.value = target
      motionRequest = undefined
      return
    }
    const eased = progress * progress * (3 - 2 * progress)
    const lerp = (a: number, b: number) => a + (b - a) * eased
    motionFrame.value = {
      hole: {
        top: lerp(from.hole.top, top),
        left: lerp(from.hole.left, left),
        width: lerp(from.hole.width, width),
        height: lerp(from.hole.height, height)
      },
      panelX: lerp(from.panelX, target.panelX),
      panelY: lerp(from.panelY, target.panelY)
    }
    motionRequest = requestAnimationFrame(draw)
  }
  motionRequest = requestAnimationFrame(draw)
  // #endif
})

/** App 的外扩阴影会填入透明开孔，改由真实遮罩承接；高亮插槽仍负责自己的边框与内容。 */
const ownsMask = computed(() => {
  let owned = props.mask && !slots.highlight
  // #ifdef APP
  owned = props.mask
  // #endif
  return owned
})
const maskPaint = computed(() => (isDefined(props.maskColor) ? props.maskColor : themeTokens.value['tour-highlight-shadow-color']))

const maskBlocks = computed(() => {
  if (!ownsMask.value) return []
  return createTourMaskBlocks(paintedHole.value, viewport.value).map((block) => ({
    key: block.key,
    style: `${block.style}background-color:${maskPaint.value};`
  }))
})

/** 与 Sass 同一落点：令牌有值或该平台已启用 CSS 消费时由类接管，否则继续内联当前主题的具体值。 */
const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (isDefined(props.zIndex)) style['z-index'] = String(props.zIndex)
  else Object.assign(style, theme.style('z-index', { fallback: themeTokens.value['tour-z-index'] }).value)
  return styleToString(style) + props.customStyle
})

/** 内部高亮开孔：border-box 下直接给最终尺寸，不依赖原生 padding 与 content-box。 */
const cornerMaskStyle = computed(
  () =>
    `position:fixed;overflow:hidden;pointer-events:none;top:${paintedHole.value.top}px;left:${paintedHole.value.left}px;width:${paintedHole.value.width}px;height:${paintedHole.value.height}px;z-index:1;`
)
/** 使用窗口长边的实际像素覆盖遮罩，兼容原生单位限制及横屏。 */
const maskSpread = computed(() => `${Math.max(viewport.value.width, viewport.value.height)}px`)
const cornerShadowStyle = computed(
  () => `width:100%;height:100%;border-radius:${borderRadiusPx.value};box-shadow:0 0 0 ${maskSpread.value} ${maskPaint.value};`
)
/** 四个裁剪的圆环只绘制圆角外侧，中央保持透明，不依赖原生 box-shadow 的挖空行为。 */
const maskCorners = computed(() => {
  const { width, height } = paintedHole.value
  const radius = Math.max(0, Math.min(toNumber(props.borderRadius, 4), width / 2, height / 2))
  if (!radius) return []
  return [
    { key: 'top-left', x: 0, y: 0, dx: -radius, dy: -radius },
    { key: 'top-right', x: width - radius, y: 0, dx: -radius * 2, dy: -radius },
    { key: 'bottom-left', x: 0, y: height - radius, dx: -radius, dy: -radius * 2 },
    { key: 'bottom-right', x: width - radius, y: height - radius, dx: -radius * 2, dy: -radius * 2 }
  ].map((corner) => ({
    key: corner.key,
    style: `position:absolute;left:${corner.x}px;top:${corner.y}px;width:${radius}px;height:${radius}px;overflow:hidden;`,
    ringStyle:
      `position:absolute;left:${corner.dx}px;top:${corner.dy}px;width:${radius * 4}px;height:${radius * 4}px;box-sizing:border-box;` +
      `border-width:${radius}px;border-style:solid;border-color:${maskPaint.value};border-radius:${radius * 2}px;`
  }))
})
const highlightStyle = computed(() => {
  const duration = useAndroidMotion ? 0 : durationMs.value
  const rect = paintedHole.value
  const style: Record<string, string> = {
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${Math.max(rect.width, 0)}px`,
    height: `${Math.max(rect.height, 0)}px`,
    'border-radius': borderRadiusPx.value,
    'animation-duration': `${duration}ms`,
    'transition-property': 'top,left,border-radius',
    'transition-duration': `${duration}ms`,
    // 原生端 transition/animation 曲线未达三端一致支持：保留具体值，不登记 CSS 变量消费。
    'transition-timing-function': themeTokens.value['tour-highlight-animation-timing'],
    'animation-timing-function': themeTokens.value['tour-highlight-animation-timing']
  }
  return tourStyleObjectToString(style) + tourStyleObjectToString(props.highlightStyle as TourHighlightStyle)
})

/**
 * highlight 插槽作用域沿用旧版：`elementInfo` 是样式字符串而不是矩形数据，
 * 且不合并 highlightStyle（旧版插槽完全接管高亮样式）。
 */
const highlightSlotStyle = computed(() => {
  const rect = paintedHole.value
  const duration = useAndroidMotion ? 0 : durationMs.value
  if (!elementInfo.value) return `transition:${durationMs.value}ms all;`
  const style: Record<string, string> = {
    transition: `${duration}ms all,boxShadow 0s,height 0s,width 0s`,
    'border-radius': borderRadiusPx.value,
    padding: `${stepPadding.value}px`,
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    height: `${Math.max(0, rect.height - stepPadding.value * 2)}px`,
    width: `${Math.max(0, rect.width - stepPadding.value * 2)}px`
  }
  // App 已由组件绘制真实蒙版，不能再让插槽的外扩阴影盖住开孔。
  // #ifndef APP
  if (props.mask && isDefined(props.maskColor)) style['box-shadow'] = `0 0 0 ${maskSpread.value} ${props.maskColor}`
  // #endif
  return tourStyleObjectToString(style)
})

const popoverWrapperStyle = computed(
  () =>
    createTourPopoverWrapperStyle(resolvedPlacement.value, hole.value, viewport.value, stepOffset.value) +
    styleToString(theme.style('popover-z-index', { fallback: themeTokens.value['tour-popover-z-index'] }).value) +
    // Android 的 view 会裁剪移出容器的子节点。整层移动，提示内容才不会被截断。
    (useAndroidMotion
      ? createTourPopoverTransform({ x: popoverShift.value.x + motionOffset.value.x, y: popoverShift.value.y + motionOffset.value.y })
      : `transition-property:top,bottom,left,right;transition-duration:${durationMs.value}ms;transition-timing-function:ease;`)
)

/** 背景先走单层变量兼容路径；padding、圆角与宽度按同一落点交给类或内联当前主题的具体值。 */
const popoverStyle = computed(() => {
  const background = theme.style('popover-bg', { fallback: themeTokens.value['tour-popover-bg'] }).value
  if (!theme.enabled('popover-bg').value) {
    background['background-color'] = componentBackground(themeTokens.value, 'tour-popover-bg')
  }
  return (
    styleToString(background) +
    styleToString({
      ...theme.style('popover-padding', { fallback: themeTokens.value['tour-popover-padding'] }).value,
      ...theme.style('popover-radius', { fallback: themeTokens.value['tour-popover-radius'] }).value,
      ...theme.style('popover-max-width', { fallback: themeTokens.value['tour-popover-max-width'] }).value,
      ...theme.style('popover-min-width', { fallback: themeTokens.value['tour-popover-min-width'] }).value
    }) +
    'box-sizing:border-box;' +
    (useAndroidMotion
      ? ''
      : `transition-property:transform;transition-duration:${durationMs.value}ms;transition-timing-function:ease;` +
        createTourPopoverTransform(popoverShift.value))
  )
})

const infoStyle = computed(
  () =>
    styleToString({
      ...theme.style('info-font-size', { fallback: themeTokens.value['tour-info-font-size'] }).value,
      ...theme.style('info-line-height', { fallback: themeTokens.value['tour-info-line-height'] }).value,
      ...theme.style('info-color', { fallback: themeTokens.value['tour-info-color'] }).value
    }) + 'text-align:left;word-break:break-all;align-self:stretch;'
)

/** 原生 rich-text 内部文本不按类寻址，保留具体值；外层 info 容器仍消费同一组 Token。 */
const richTextStyle = computed(
  () =>
    styleToString({
      'font-size': themeTokens.value['tour-info-font-size'],
      'line-height': themeTokens.value['tour-info-line-height'],
      color: themeTokens.value['tour-info-color']
    }) + 'width:100%;'
)

const buttonsStyle = computed(() =>
  styleToString(theme.style('buttons-margin-top', { fallback: themeTokens.value['tour-buttons-margin-top'] }).value)
)

function noop() {}

function hasSlot(name: 'prev' | 'skip' | 'next' | 'finish'): boolean {
  return Boolean(slots[name])
}

function handlePrevBySlot() {
  if (hasSlot('prev')) handlePrev()
}

function handleSkipBySlot() {
  if (hasSlot('skip')) handleSkip()
}

function handleNextBySlot() {
  if (hasSlot('next')) handleNext()
}

function handleFinishBySlot() {
  if (hasSlot('finish')) handleFinish()
}

function clearMeasureTimer() {
  if (measureTimer === null) return
  clearTimeout(measureTimer)
  measureTimer = null
}

function clearPopoverTimer() {
  if (popoverTimer === null) return
  clearTimeout(popoverTimer)
  popoverTimer = null
}

function clearSuppressTimer() {
  if (suppressTimer === null) return
  clearTimeout(suppressTimer)
  suppressTimer = null
}

function invalidatePending() {
  measureToken++
  popoverToken++
  clearMeasureTimer()
  clearPopoverTimer()
  measurement.cancel()
}

/** finish/skip 后仅抑制同一次索引刷新的测量，下一次真实操作仍会重新测量。 */
function suppressNextMeasure() {
  invalidatePending()
  suppressMeasure = true
  clearSuppressTimer()
  suppressTimer = setTimeout(() => {
    suppressTimer = null
    suppressMeasure = false
  }, 0)
}

/** 统一调度一次测量；新请求作废旧请求与迟到结果。 */
function scheduleMeasure(emitCurrent: boolean, allowScroll: boolean, delay = FRAME_DELAY, attempt = 0) {
  clearMeasureTimer()
  const token = ++measureToken
  measurement.cancel()
  measureTimer = setTimeout(() => {
    measureTimer = null
    void runMeasure(token, emitCurrent, allowScroll, attempt)
  }, delay)
}

function schedulePopoverMeasure(pass = 0) {
  clearPopoverTimer()
  const token = ++popoverToken
  popoverTimer = setTimeout(() => {
    popoverTimer = null
    void runPopoverMeasure(token, pass)
  }, POPOVER_DELAY)
}

function isStale(token: number, kind: 'measure' | 'popover'): boolean {
  if (disposed || !props.modelValue) return true
  return kind === 'measure' ? token !== measureToken : token !== popoverToken
}

async function runMeasure(token: number, emitCurrent: boolean, allowScroll: boolean, attempt: number) {
  if (isStale(token, 'measure')) return
  const windowInfo = readTourWindow()
  if (windowInfo) viewport.value = { width: windowInfo.width, height: windowInfo.height }

  const element = currentStep.value.element
  const rectPromise = element ? measurement.readRect(element, props.scope) : null
  // 旧版打开时在测量返回前就发出 update:current，这里保持同样的先后顺序。
  if (emitCurrent && attempt === 0) emit('update:current', currentIndex.value)
  if (!element || !rectPromise) return

  const rect = await rectPromise
  if (isStale(token, 'measure')) return

  if (!rect) {
    if (attempt < MEASURE_RETRY_DELAYS.length) {
      scheduleMeasure(emitCurrent, allowScroll, MEASURE_RETRY_DELAYS[attempt], attempt + 1)
      return
    }
    handleMissing(element)
    return
  }

  applyRect(rect)
  if (allowScroll) {
    const target = resolveTourScroll(rect, viewport.value, {
      padding: toNumber(props.padding, 8),
      bottomSafetyOffset: toNumber(props.bottomSafetyOffset, 100),
      topOffset: topOffset.value
    })
    if (target) {
      await runScroll(token, element, target, rect)
      if (isStale(token, 'measure')) return
    }
  }

  schedulePopoverMeasure()
}

function applyRect(rect: TourRect) {
  elementInfo.value = { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
  isElementInTop.value = isTourRectInTop(rect, viewport.value)
  popoverSize.value = null
  popoverShift.value = { x: 0, y: 0 }
  resolvedPlacement.value = resolveTourPlacement(
    currentStep.value.placement,
    isElementInTop.value,
    expandTourRect(rect, stepPadding.value),
    viewport.value,
    stepOffset.value,
    null
  )
}

function isSimpleSelector(selector: string): boolean {
  return /^[#.][\w-]+$/.test(selector)
}

/** 旧版滚动契约：顶部留出 topSafetyOffset+padding，底部留出 bottomSafetyOffset+padding。 */
async function runScroll(token: number, element: string, target: ReturnType<typeof resolveTourScroll>, rect: TourRect) {
  if (!target) return
  // 先按目标位置更新开孔，滚动完成后再用真实矩形校正。
  elementInfo.value = { top: target.targetTop, left: rect.left, width: rect.width, height: rect.height }
  isElementInTop.value = isTourRectInTop(elementInfo.value, viewport.value)

  const currentScrollTop = await measurement.readScrollTop()
  if (isStale(token, 'measure')) return

  const duration = durationMs.value
  let options: Record<string, unknown> | null = null
  if (currentScrollTop !== null) {
    options = { scrollTop: Math.max(0, currentScrollTop + target.delta), duration }
  } else if (isSimpleSelector(element)) {
    // 读不到页面滚动位置时，用公开的 selector+offsetTop 落到同一最终位置。
    options = { selector: element, offsetTop: (readTourWindow()?.top ?? 0) - target.targetTop, duration }
  }
  if (!options) {
    // 既读不到页面滚动位置、选择器又无法用于 pageScrollTo：回到真实矩形，不保留乐观位置。
    elementInfo.value = { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
    isElementInTop.value = isTourRectInTop(rect, viewport.value)
    return
  }

  await new Promise<void>((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(fallbackTimer)
      resolve()
    }
    const fallbackTimer = setTimeout(finish, duration + 200)
    const started = scrollTourPage({ ...options, success: finish, fail: finish })
    if (!started) finish()
  })
  if (isStale(token, 'measure')) return

  // 滚动完成后重新测量真实位置，并作废滚动前的乐观值。
  scheduleMeasure(false, false, FRAME_DELAY)
}

/** 缺失目标：emit error 后按 missingStrategy 执行，stop 保持当前状态。 */
function handleMissing(element: string) {
  emit('error', { message: '无法找到指定的引导元素', element })
  if (props.missingStrategy === 'skip') {
    handleNext()
  } else if (props.missingStrategy === 'hide') {
    emit('update:modelValue', false)
  }
}

/** 提示框尺寸测量：只用于 auto 防溢出与夹紧，失败时保持旧版定位。 */
async function runPopoverMeasure(token: number, pass: number) {
  if (isStale(token, 'popover') || !elementInfo.value) return
  await nextTick()
  if (isStale(token, 'popover')) return
  const rect = await measurement.readRect(`#${popoverId}`, instance ? instance.proxy : undefined)
  if (isStale(token, 'popover')) return
  if (!rect) {
    if (pass < POPOVER_MAX_PASS) schedulePopoverMeasure(pass + 1)
    return
  }

  // 测量值包含当前夹紧位移，先还原未位移矩形再重新计算。
  const base: TourRect = {
    top: rect.top - popoverShift.value.y - motionOffset.value.y,
    left: rect.left - popoverShift.value.x - motionOffset.value.x,
    width: rect.width,
    height: rect.height
  }
  popoverSize.value = { width: rect.width, height: rect.height }
  if (useAndroidMotion) lastPopoverSize.value = popoverSize.value
  const nextPlacement = resolveTourPlacement(
    currentStep.value.placement,
    isElementInTop.value,
    hole.value,
    viewport.value,
    stepOffset.value,
    popoverSize.value
  )
  if (nextPlacement !== resolvedPlacement.value) {
    resolvedPlacement.value = nextPlacement
    if (pass < POPOVER_MAX_PASS) {
      schedulePopoverMeasure(pass + 1)
      return
    }
  }
  popoverShift.value = clampTourPopover(base, viewport.value)
}

function handlePrev() {
  if (currentIndex.value > 0) {
    const oldIndex = currentIndex.value
    currentIndex.value--
    emit('prev', {
      prevCurrent: oldIndex,
      current: currentIndex.value,
      total: props.steps.length,
      isElementInTop: isElementInTop.value
    })
    emit('change', { current: currentIndex.value })
  }
}

function handleNext() {
  if (currentIndex.value < props.steps.length - 1) {
    const oldIndex = currentIndex.value
    currentIndex.value++
    emit('next', {
      prevCurrent: oldIndex,
      current: currentIndex.value,
      total: props.steps.length,
      isElementInTop: isElementInTop.value
    })
    emit('change', { current: currentIndex.value })
  } else {
    handleFinish()
  }
}

function handleFinish() {
  suppressNextMeasure()
  emit('finish', {
    current: currentIndex.value,
    total: props.steps.length
  })
  currentIndex.value = 0
  emit('update:modelValue', false)
}

function handleSkip() {
  suppressNextMeasure()
  emit('skip', {
    current: currentIndex.value,
    total: props.steps.length
  })
  currentIndex.value = 0
  emit('update:modelValue', false)
}

function handleMask() {
  if (props.clickMaskNext) {
    handleNext()
  }
}

watch(
  () => props.current,
  (value) => {
    currentIndex.value = value
  }
)

watch(currentIndex, (value) => {
  emit('update:current', value)
  if (!props.modelValue || suppressMeasure) return
  invalidatePending()
  scheduleMeasure(false, true)
})

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      suppressMeasure = false
      clearSuppressTimer()
      const windowInfo = readTourWindow()
      if (windowInfo) viewport.value = { width: windowInfo.width, height: windowInfo.height }
      invalidatePending()
      scheduleMeasure(true, true)
    } else {
      invalidatePending()
      if (useAndroidMotion) {
        elementInfo.value = null
        lastPopoverSize.value = null
      }
    }
  },
  { immediate: true }
)

watch(
  () => props.steps,
  () => {
    if (!props.modelValue || suppressMeasure) return
    invalidatePending()
    scheduleMeasure(false, true)
  },
  { deep: true }
)

onBeforeUnmount(() => {
  disposed = true
  cancelMotion()
  suppressMeasure = false
  clearSuppressTimer()
  invalidatePending()
  measurement.dispose()
})

defineExpose<TourExpose>({
  handlePrev,
  handleNext,
  handleFinish,
  handleSkip
})
</script>

<style lang="scss">
@use './index.scss';
</style>
