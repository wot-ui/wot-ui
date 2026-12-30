<template>
  <view v-if="show" class="wd-notice-bar" :class="[rootClass, props.customClass]" :style="rootStyle">
    <!-- prefix prop 优先于 prefix 插槽；两者都没有时不渲染空容器，避免多出间距。 -->
    <view v-if="props.prefix" class="wd-notice-bar__prefix" :style="prefixStyle">
      <WotStyleResolver
        v-if="prefixSizeCssEnabled"
        :key="prefixSizeRevision"
        class="wd-notice-bar__prefix-size-probe"
        :revision="prefixSizeRevision"
        :properties="['font-size']"
        @resolved="onPrefixSizeResolved"
      />
      <wd-icon class="wd-notice-bar__prefix-icon" :name="props.prefix" :size="prefixSize" :color="prefixTextColor" />
    </view>
    <view v-else-if="slots.prefix" class="wd-notice-bar__prefix-slot">
      <slot name="prefix" />
    </view>
    <view
      :id="wrapId"
      class="wd-notice-bar__wrap"
      :class="{ 'wd-notice-bar__wrap--wrap': isWrapMode }"
      :style="wrapStyle"
      @touchstart="handleTouchStart"
      @touchend="handleTouchEnd"
      @click="handleWrapClick"
    >
      <view
        :id="contentId"
        class="wd-notice-bar__content"
        :class="{
          'wd-notice-bar__content--vertical': isVertical,
          'wd-notice-bar__content--wrap': isWrapMode,
          'wd-notice-bar__content--ellipsis': isEllipsisMode
        }"
        :style="contentStyle"
        @transitionend="handleTransitionEnd"
        @click.stop="handleClick"
      >
        <!-- 竖向多条目逐行渲染，末尾追加首条克隆承接循环跳回；key 只用索引，允许相同文案。 -->
        <template v-if="isVertical">
          <view v-for="(item, index) in textArray" :id="rowId(index)" :key="'row-' + index" class="wd-notice-bar__row" :style="rowStyle">
            <text class="wd-notice-bar__text" :class="textClass(false)" :style="textStyle">{{ item }}</text>
          </view>
          <view
            v-if="textArray.length > 1"
            :id="rowId(textArray.length)"
            :key="'row-' + textArray.length"
            class="wd-notice-bar__row"
            :style="rowStyle"
          >
            <text class="wd-notice-bar__text" :class="textClass(false)" :style="textStyle">{{ textArray[0] }}</text>
          </view>
        </template>
        <template v-else>
          <slot>
            <text class="wd-notice-bar__text" :class="textClass(isEllipsisMode)" :style="textStyle">{{ currentText }}</text>
          </slot>
        </template>
      </view>
    </view>
    <!-- suffix 插槽覆盖默认关闭图标；默认图标只在 closable 时渲染。 -->
    <view v-if="slots.suffix" class="wd-notice-bar__suffix">
      <slot name="suffix" />
    </view>
    <view v-else-if="props.closable" class="wd-notice-bar__suffix wd-notice-bar__close" :style="suffixStyle" @click.stop="handleClose">
      <WotStyleResolver
        v-if="suffixSizeCssEnabled"
        :key="suffixSizeRevision"
        class="wd-notice-bar__suffix-size-probe"
        :revision="suffixSizeRevision"
        :properties="['font-size']"
        @resolved="onSuffixSizeResolved"
      />
      <wd-icon class="wd-notice-bar__suffix-icon" name="close" :size="suffixSize" :color="suffixColor" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { noticeBarProps, type NoticeBarClickPayload, type NoticeBarExpose } from './types'
import { createNoticeBarId } from './id'
import {
  createNoticeBarMeasure,
  isContentTransitionEnd,
  readNoticeBarRects,
  resolveNoticeBarStep,
  resolveVerticalAdvance,
  type NoticeBarMetrics,
  type NoticeBarStep,
  type NoticeBarStepPhase
} from './measure'
import { getStyleValue, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebNoticeBarTheme } from '../../styles/generated/theme-web-notice-bar.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken, ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { isThemeStyleEnabled, themeStyleClass } from '../../styles/theme-style'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { noticeBarTheme } from './theme.generated'

defineOptions({ name: 'wd-notice-bar', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(noticeBarProps)
const emit = defineEmits<{
  close: []
  next: [index: number]
  click: [payload: NoticeBarClickPayload]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebNoticeBarTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebNoticeBarTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(noticeBarTheme, tokens)
const slots = useSlots()
const instance = getCurrentInstance()
const scope = instance?.proxy

/** 循环跳回后等待一帧再启动下一段，避免同一批样式更新吞掉瞬时位移。 */
const JUMP_SETTLE_MS = 20
/** 布局未就绪时先进行有界补测。 */
const RETRY_LIMIT = 2
const RETRY_DELAY = 50
/** 已开始的轮播遇到临时查询失败时低频恢复；隐藏、关闭和卸载均取消。 */
const RECOVERY_DELAY = 1000
/** transitionend 缺失时的兜底余量；原生端不会因此被无限等待阻塞。 */
const END_MARGIN_MS = 250

const token = (name: ThemeToken) => readThemeToken(tokens.value, name)
/** 仍保留具体值的用途：wd-icon 的尺寸/颜色是原生参数，关闭图标的 inherit 分支也要在逻辑层合并。 */
const noticeBarTokens = computed(() => ({
  suffixColor: token('notice-bar-suffix-color')
}))

const rootNode = 'wd-notice-bar'
const textNode = 'wd-notice-bar__text'
/** 平坦 BEM modifier 后缀固定为令牌名去掉 notice-bar- 前缀，与 SCSS 编译后的选择器一一对应。 */
function tokenClass(name: ComponentCssToken, node: string) {
  return node + '--' + name.slice('notice-bar-'.length)
}
/** 组件令牌的具体值兼容入口：已验收落点交给 SCSS 并返回空对象，未启用平台仍输出当前主题值。 */
function themedClass(name: ComponentCssToken, property: string, consumer: string, node: string, explicitStyle = '') {
  return themeStyleClass(() => tokens.value, name, consumer, property, '.' + tokenClass(name, node), explicitStyle)
}

const idPrefix = createNoticeBarId()
const wrapId = `${idPrefix}-wrap`
const contentId = `${idPrefix}-content`

const show = ref(true)
const currentIndex = ref(0)
const verticalIndex = ref(0)
const wrapWidth = ref(0)
const contentWidth = ref(0)
const contentHeight = ref(0)

const axis = ref<'x' | 'y'>('x')
const translate = ref(0)
const duration = ref(0)
const delaySeconds = ref(0)
const transitionEnabled = ref(false)
const animating = ref(false)

let mounted = false
let disposed = false
let visible = true
let runToken = 0
let measureToken = 0
let stepStartedAt = 0
let endTimer: ReturnType<typeof setTimeout> | undefined
let advanceTimer: ReturnType<typeof setTimeout> | undefined
let retryTimer: ReturnType<typeof setTimeout> | undefined
let touchStartPoint: { clientX: number; clientY: number } | null = null
let touchRects: {
  wrap: Record<string, unknown> | null
  content: Record<string, unknown> | null
  from: number
  to: number
  duration: number
  delay: number
  startedAt: number
  enabled: boolean
  axis: 'x' | 'y'
} | null = null
let touchRequest = 0
let suppressClickAfterTouch = false
let suppressClickTimer: ReturnType<typeof setTimeout> | undefined
let touchHitEvaluated = false
let transitionFrom = 0

const textArray = computed<readonly string[]>(() => (Array.isArray(props.text) ? props.text : [props.text]))
const currentText = computed(() => textArray.value[currentIndex.value])
const isVertical = computed(() => props.direction === 'vertical')
const isWrapMode = computed(() => !isVertical.value && props.wrapable && !props.scrollable)
/** 横向禁止滚动时的单行省略；旧版通过 ellipse 修饰符把内容改回 static 并做 text-overflow。 */
const isEllipsisMode = computed(() => !isVertical.value && !props.scrollable && !props.wrapable)

/** 类型色板：颜色由令牌类承接；前置图标颜色是 wd-icon 的原生参数，需要具体值。 */
const typePalette = computed(() => {
  switch (props.type) {
    case 'info':
      return {
        rootColor: token('notice-bar-info-color'),
        textColor: token('notice-bar-info-color'),
        prefixColor: token('notice-bar-info-color')
      }
    case 'danger':
      return {
        rootColor: token('notice-bar-danger-color'),
        textColor: token('notice-bar-danger-color'),
        prefixColor: token('notice-bar-danger-color')
      }
    case 'warning':
      return {
        rootColor: token('notice-bar-warning-color'),
        textColor: token('notice-bar-warning-color'),
        prefixColor: token('notice-bar-warning-color')
      }
    default:
      // 旧版空 type 不套色板，文字继承父级；原生端需具体值，统一回落到正文色。
      return { rootColor: token('text-main'), textColor: token('text-main'), prefixColor: token('text-main') }
  }
})
/** 类型颜色各取一个 role；info 背景不在消费表内，仍走旧背景入口。 */
type NoticeRootColorRole = 'info-color' | 'danger-color' | 'warning-color'
type NoticeTextColorRole = 'text-info-color' | 'text-danger-color' | 'text-warning-color'
type NoticeBackgroundRole = 'danger-bg' | 'warning-bg'
const typeColorRole = computed<NoticeRootColorRole | null>(() =>
  props.type === 'info' || props.type === 'danger' || props.type === 'warning' ? (`${props.type}-color` as NoticeRootColorRole) : null
)
const typeTextColorRole = computed<NoticeTextColorRole | null>(() =>
  props.type === 'info' || props.type === 'danger' || props.type === 'warning' ? (`text-${props.type}-color` as NoticeTextColorRole) : null
)
const typeBackgroundRole = computed<NoticeBackgroundRole | null>(() =>
  props.type === 'danger' || props.type === 'warning' ? (`${props.type}-bg` as NoticeBackgroundRole) : null
)

/** 显式 color（customStyle 或 props.color）优先于类型令牌。 */
const explicitColor = computed(() => getStyleValue(props.customStyle, 'color') || props.color)
/** 需要具体值的落点：关闭图标的 inherit 分支与空 type 的正文色。 */
const rootTextColor = computed(() => explicitColor.value || typePalette.value.rootColor)
const prefixTextColor = computed(() => explicitColor.value || typePalette.value.prefixColor)
/** customStyle 的字号/行高原先会转发给内部节点，这里保留同一优先级。 */
const explicitRootFontSize = computed(() => getStyleValue(props.customStyle, 'font-size'))
const explicitRootLineHeight = computed(() => getStyleValue(props.customStyle, 'line-height'))
const prefixSizeCssEnabled = theme.enabled('prefix-size')
const prefixSizeFallback = theme.use('prefix-size')
const prefixSizeRevision = computed(() => JSON.stringify(['notice-bar-prefix-size', prefixSizeFallback.value, prefixSizeCssEnabled.value]))
const prefixSizeBridge = useResolvedStyleProperty('font-size', prefixSizeRevision, prefixSizeFallback, prefixSizeCssEnabled)
const prefixSize = prefixSizeBridge.value
function onPrefixSizeResolved(values: Record<string, string>, revision?: string) {
  prefixSizeBridge.onResolved(values, revision)
}
const suffixSizeCssEnabled = theme.enabled('suffix-size')
const suffixSizeFallback = theme.use('suffix-size')
const suffixSizeRevision = computed(() => JSON.stringify(['notice-bar-suffix-size', suffixSizeFallback.value, suffixSizeCssEnabled.value]))
const suffixSizeBridge = useResolvedStyleProperty('font-size', suffixSizeRevision, suffixSizeFallback, suffixSizeCssEnabled)
const suffixSize = suffixSizeBridge.value
function onSuffixSizeResolved(values: Record<string, string>, revision?: string) {
  suffixSizeBridge.onResolved(values, revision)
}
const suffixColor = computed(() => (noticeBarTokens.value.suffixColor === 'inherit' ? rootTextColor.value : noticeBarTokens.value.suffixColor))

const rootClass = computed(() => {
  const classes = ['wd-notice-bar']
  if (props.type) classes.push(`is-${props.type}`)
  if (isVertical.value) classes.push('wd-notice-bar--ellipse')
  else if (!props.wrapable && !props.scrollable) classes.push('wd-notice-bar--ellipse')
  if (isWrapMode.value) classes.push('wd-notice-bar--wrap')
  // 类型色板按 type 互斥取一个令牌；显式 color/backgroundColor 由内联值优先。
  if (typeColorRole.value) classes.push(theme.class(typeColorRole.value, { explicit: props.customStyle }).value)
  if (typeBackgroundRole.value) classes.push(theme.class(typeBackgroundRole.value, { explicit: props.customStyle }).value)
  else if (props.type === 'info') classes.push(themedClass('notice-bar-info-bg', 'background-color', 'notice-bar.root', rootNode, props.customStyle))
  return classes.filter(Boolean).join(' ')
})

/** 内边距/字号/行高/圆角落在根节点；背景与颜色按类型令牌或显式值取舍。 */
const rootStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('padding').value,
    ...theme.style('line-height').value,
    ...theme.style('radius').value
  }
  if (explicitRootFontSize.value) style['font-size'] = explicitRootFontSize.value
  else Object.assign(style, theme.style('font-size').value)
  // 背景：显式 backgroundColor 优先；info/danger/warning 走类型令牌，空 type 透明。
  if (props.backgroundColor) style['background-color'] = props.backgroundColor
  else if (props.type === 'info') {
    if (!isThemeStyleEnabled('notice-bar-info-bg', 'notice-bar.root', 'background-color', '.' + tokenClass('notice-bar-info-bg', rootNode)))
      style['background-color'] = componentBackground(tokens.value, 'notice-bar-info-bg')
  } else if (typeBackgroundRole.value) Object.assign(style, theme.style(typeBackgroundRole.value).value)
  else style['background-color'] = 'transparent'
  // 颜色：显式 color/customStyle 优先，其次类型令牌，空 type 回落正文色。
  if (explicitColor.value) style.color = explicitColor.value
  else if (typeColorRole.value) Object.assign(style, theme.style(typeColorRole.value).value)
  else style.color = token('text-main')
  return styleToString(style) + props.customStyle
})

const prefixStyle = computed(() => styleToString(theme.style('prefix-margin-right').value))
const suffixStyle = computed(() => styleToString(theme.style('suffix-margin-left').value))
/** 竖向行高同时决定容器高度；行与容器同源取值，测量仍以实际渲染为准。 */
const rowHeightStyle = computed<Record<string, string>>(() =>
  explicitRootLineHeight.value ? { height: explicitRootLineHeight.value } : theme.style('row-height').value
)
const wrapStyle = computed(() => {
  if (isWrapMode.value) return ''
  return styleToString(explicitRootLineHeight.value ? { height: explicitRootLineHeight.value } : theme.style('wrap-height').value)
})
const rowStyle = computed(() => styleToString(rowHeightStyle.value))

/** 正文颜色按类型互斥取一个令牌；显式 color/customStyle 优先。 */
function textClass(ellipsis: boolean) {
  const classes = [textNode]
  if (ellipsis) classes.push('wd-notice-bar__text--ellipsis')
  if (!explicitColor.value && typeTextColorRole.value) classes.push(theme.class(typeTextColorRole.value, { explicit: props.customStyle }).value)
  return classes.filter(Boolean).join(' ')
}
const textStyle = computed(() => {
  const style: Record<string, string> = {}
  if (explicitColor.value) style.color = explicitColor.value
  else if (typeTextColorRole.value) Object.assign(style, theme.style(typeTextColorRole.value).value)
  else style.color = token('text-main')
  if (explicitRootFontSize.value) style['font-size'] = explicitRootFontSize.value
  else Object.assign(style, theme.style('text-font-size').value)
  if (explicitRootLineHeight.value) style['line-height'] = explicitRootLineHeight.value
  else Object.assign(style, theme.style('text-line-height').value)
  if (!isWrapMode.value) style['white-space'] = 'nowrap'
  return styleToString(style)
})

const contentStyle = computed(() => {
  const style: Record<string, string> = {
    transform: `${axis.value === 'y' ? 'translateY' : 'translateX'}(${formatPx(translate.value)})`
  }
  style.transition = transitionEnabled.value ? `all ${formatSeconds(duration.value)}s linear ${formatSeconds(delaySeconds.value)}s` : 'none'
  return styleToString(style)
})

/** 输出最多三位小数的秒数，避免极小值变成科学计数法。 */
function formatSeconds(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  return value.toFixed(3).replace(/\.?0+$/, '') || '0'
}

/** 平移值同样避免浮点长尾；负零统一为 0px。 */
function formatPx(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0px'
  return `${Math.round(value * 100) / 100}px`
}

function rowId(index: number) {
  return `${idPrefix}-row-${index}`
}

const measureController = createNoticeBarMeasure((done) => readNoticeBarRects(scope, wrapId, contentId, done))

function canRun() {
  return mounted && !disposed && show.value && visible
}

/** speed 非法、不可滚动或单条竖向时不进入测量与循环，保持静止。 */
function canAnimate() {
  if (!Number.isFinite(props.speed) || props.speed <= 0) return false
  if (isVertical.value) return textArray.value.length > 1
  return props.scrollable && textArray.value.length > 0
}

function clearEndTimer() {
  if (endTimer === undefined) return
  clearTimeout(endTimer)
  endTimer = undefined
}

function clearAdvanceTimer() {
  if (advanceTimer === undefined) return
  clearTimeout(advanceTimer)
  advanceTimer = undefined
}

function clearRetryTimer() {
  if (retryTimer === undefined) return
  clearTimeout(retryTimer)
  retryTimer = undefined
}

/** 取消所有在途测量与计时器；调用方负责推进 token 使迟到回调失效。 */
function clearPending() {
  clearEndTimer()
  clearAdvanceTimer()
  clearRetryTimer()
  measureController.cancel()
  measureToken++
}

function resetIndices() {
  currentIndex.value = 0
  verticalIndex.value = 0
}

function clearVisual() {
  axis.value = isVertical.value ? 'y' : 'x'
  translate.value = 0
  transitionFrom = 0
  duration.value = 0
  delaySeconds.value = 0
  transitionEnabled.value = false
  animating.value = false
}

function applyMetrics(metrics: NoticeBarMetrics) {
  wrapWidth.value = metrics.wrapWidth
  contentWidth.value = metrics.contentWidth
  contentHeight.value = metrics.contentHeight
}

function applyStep(step: NoticeBarStep) {
  if (!canRun()) return
  transitionFrom = translate.value
  axis.value = step.axis
  translate.value = step.translate
  duration.value = step.duration
  delaySeconds.value = step.delay
  transitionEnabled.value = true
  animating.value = true
  stepStartedAt = Date.now()
  armEndTimer(step)
}

/** transitionend 缺失或原生未派发时的兜底；真实事件先到会清掉此计时器。 */
function armEndTimer(step: NoticeBarStep) {
  clearEndTimer()
  const wait = Math.max(0, step.delay + step.duration) * 1000 + END_MARGIN_MS
  endTimer = setTimeout(() => {
    endTimer = undefined
    finishStep('timer')
  }, wait)
}

function scheduleAdvance() {
  clearAdvanceTimer()
  advanceTimer = setTimeout(() => {
    advanceTimer = undefined
    advance()
  }, JUMP_SETTLE_MS)
}

/**
 * 一段位移结束：横向瞬时跳到容器右侧再改文案；竖向按行推进，越界时瞬时回到顶部。
 * animating 同时充当重复 transitionend 的单次结束标志。
 */
function finishStep(source: 'transitionend' | 'timer') {
  if (!canRun() || !animating.value) return
  // 带延迟时忽略早于延迟结束的迟到事件，避免上一段结束事件提前结束新一段。
  if (source === 'transitionend' && delaySeconds.value > 0 && Date.now() - stepStartedAt < delaySeconds.value * 1000) return
  animating.value = false
  clearEndTimer()
  if (!isVertical.value) {
    applyJump('x', wrapWidth.value + 1)
  } else {
    const next = resolveVerticalAdvance(verticalIndex.value, textArray.value.length)
    verticalIndex.value = next.index
    if (next.jump) applyJump('y', 0)
    else {
      transitionEnabled.value = false
      duration.value = 0
      delaySeconds.value = 0
    }
  }
  scheduleAdvance()
}

function applyJump(nextAxis: 'x' | 'y', value: number) {
  axis.value = nextAxis
  translate.value = value
  transitionFrom = value
  duration.value = 0
  delaySeconds.value = 0
  transitionEnabled.value = false
}

/**
 * 测量或滚动计划失败时停在可见位置：横向从右侧跳回起点，竖向保留当前行。
 * 避免循环中途测量失败后内容停在容器外形成空白。
 */
function settleStatic() {
  if (!isVertical.value) {
    applyJump('x', 0)
    return
  }
  transitionEnabled.value = false
  duration.value = 0
  delaySeconds.value = 0
}

function advance() {
  if (!canRun() || !canAnimate()) return
  const length = textArray.value.length
  if (length === 0) return
  currentIndex.value = currentIndex.value >= length - 1 ? 0 : currentIndex.value + 1
  emit('next', currentIndex.value)
  requestStep('loop', RETRY_LIMIT)
}

/**
 * 每次滚动前重新测量内容；旧请求、超时或卸载后的回调都会被 token 拦截。
 * 测量失败时保留当前静止状态；已开始的轮播低频重测当前条，不重复推进或派发 next。
 */
function requestStep(phase: NoticeBarStepPhase, retries: number) {
  if (!canRun() || !canAnimate()) return
  const run = runToken
  const ticket = ++measureToken
  clearRetryTimer()
  const valid = () => run === runToken && ticket === measureToken && canRun()
  void nextTick().then(() => {
    if (!valid()) return
    void measureController.measure().then((metrics) => {
      if (!valid()) return
      if (!metrics) {
        if (retries > 0) {
          retryTimer = setTimeout(() => {
            retryTimer = undefined
            if (!valid()) return
            requestStep(phase, retries - 1)
          }, RETRY_DELAY)
        } else {
          settleStatic()
          if (phase === 'loop') {
            retryTimer = setTimeout(() => {
              retryTimer = undefined
              if (!valid()) return
              requestStep(phase, RETRY_LIMIT)
            }, RECOVERY_DELAY)
          }
        }
        return
      }
      applyMetrics(metrics)
      const step = resolveNoticeBarStep(
        {
          direction: isVertical.value ? 'vertical' : 'horizontal',
          scrollable: props.scrollable,
          speed: props.speed,
          delay: props.delay,
          textCount: textArray.value.length,
          index: currentIndex.value,
          metrics
        },
        phase
      )
      if (!step) {
        settleStatic()
        return
      }
      applyStep(step)
    })
  })
}

function restart() {
  if (!mounted || disposed) return
  clearPending()
  runToken++
  resetIndices()
  clearVisual()
  wrapWidth.value = 0
  contentWidth.value = 0
  contentHeight.value = 0
  if (!show.value || !visible || !canAnimate()) return
  requestStep('start', RETRY_LIMIT)
}

/** 公开 reset：只重置动画；已关闭节点保持隐藏。 */
function reset() {
  if (disposed) return
  if (!show.value) {
    clearPending()
    runToken++
    resetIndices()
    clearVisual()
    return
  }
  restart()
}

interface NoticeTouchEvent {
  touches?: ArrayLike<{ clientX?: unknown; clientY?: unknown }>
  changedTouches?: ArrayLike<{ clientX?: unknown; clientY?: unknown }>
}

function readTouchPoint(event: NoticeTouchEvent, changed: boolean): { clientX: number; clientY: number } | null {
  const source = changed ? event.changedTouches : event.touches
  const point = source?.[0]
  const clientX = Number(point?.clientX)
  const clientY = Number(point?.clientY)
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null
  return { clientX, clientY }
}

function handleTouchStart(event: NoticeTouchEvent) {
  touchStartPoint = readTouchPoint(event, false)
  touchRects = null
  const request = ++touchRequest
  if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') return
  try {
    const query = uni.createSelectorQuery().in(scope)
    query.select('#' + wrapId).boundingClientRect()
    query.select('#' + contentId).boundingClientRect()
    query.exec((rects: unknown) => {
      if (request !== touchRequest || !Array.isArray(rects) || rects.length < 2) return
      touchRects = {
        wrap: rects[0] as Record<string, unknown> | null,
        content: rects[1] as Record<string, unknown> | null,
        from: transitionFrom,
        to: translate.value,
        duration: duration.value,
        delay: delaySeconds.value,
        startedAt: stepStartedAt,
        enabled: transitionEnabled.value,
        axis: axis.value
      }
    })
  } catch {
    touchRects = null
  }
}

function handleTouchEnd(event: NoticeTouchEvent) {
  const start = touchStartPoint
  const end = readTouchPoint(event, true)
  touchStartPoint = null
  touchHitEvaluated = false
  suppressClickAfterTouch = true
  clearTimeout(suppressClickTimer)
  suppressClickTimer = setTimeout(() => {
    suppressClickAfterTouch = false
    suppressClickTimer = undefined
  }, 500)
  if (!end || !touchRects) return
  const wrap = touchRects.wrap
  const content = touchRects.content
  const bounds = (rect: Record<string, unknown> | null) => {
    if (!rect) return null
    const left = Number(rect.left)
    const top = Number(rect.top)
    const width = Number(rect.width)
    const height = Number(rect.height)
    if (![left, top, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return null
    return { left, top, right: left + width, bottom: top + height }
  }
  const wrapBounds = bounds(wrap)
  const contentBounds = bounds(content)
  let actualContent = contentBounds
  if (touchRects.enabled && touchRects.duration > 0 && contentBounds) {
    const elapsed = (Date.now() - touchRects.startedAt - touchRects.delay * 1000) / (touchRects.duration * 1000)
    const progress = Math.max(0, Math.min(1, elapsed))
    const actualTranslate = touchRects.from + (touchRects.to - touchRects.from) * progress
    const delta = actualTranslate - touchRects.to
    actualContent =
      touchRects.axis === 'x'
        ? { ...contentBounds, left: contentBounds.left + delta, right: contentBounds.right + delta }
        : { ...contentBounds, top: contentBounds.top + delta, bottom: contentBounds.bottom + delta }
  }
  touchHitEvaluated = Boolean(wrapBounds && actualContent)
  const left = wrapBounds && actualContent ? Math.max(wrapBounds.left, actualContent.left) : NaN
  const top = wrapBounds && actualContent ? Math.max(wrapBounds.top, actualContent.top) : NaN
  const right = wrapBounds && actualContent ? Math.min(wrapBounds.right, actualContent.right) : NaN
  const bottom = wrapBounds && actualContent ? Math.min(wrapBounds.bottom, actualContent.bottom) : NaN
  const inside = right > left && bottom > top && end.clientX >= left && end.clientX <= right && end.clientY >= top && end.clientY <= bottom
  touchRects = null
  if (inside && show.value) emitClick()
}

function handleClick() {
  if (!show.value) return
  if (consumeTouchClick()) return
  emitClick()
}

function handleWrapClick() {
  if (!show.value) return
  if (consumeTouchClick()) return
  emitClick()
}

function consumeTouchClick(): boolean {
  if (!suppressClickAfterTouch) return false
  suppressClickAfterTouch = false
  clearTimeout(suppressClickTimer)
  suppressClickTimer = undefined
  if (!touchHitEvaluated) emitClick()
  return true
}

function emitClick() {
  const index = currentIndex.value
  emit('click', { index, text: textArray.value[index] })
}

function handleClose() {
  if (!show.value) return
  show.value = false
  clearPending()
  runToken++
  resetIndices()
  clearVisual()
  emit('close')
}

function handleTransitionEnd(event: unknown) {
  if (!isContentTransitionEnd(event, contentId)) return
  finishStep('transitionend')
}

function handleShow() {
  if (visible) return
  visible = true
  restart()
}

function handleHide() {
  if (!visible) return
  visible = false
  clearPending()
  runToken++
  resetIndices()
  clearVisual()
}

watch(
  () => props.text,
  () => restart(),
  { deep: true }
)

/** 方向、可滚动、换行、速度与延迟改变都重测并从头播放；关闭状态不重新显示。 */
watch(
  () => [props.direction, props.scrollable, props.wrapable, props.delay, props.speed],
  () => restart()
)

onMounted(() => {
  mounted = true
  visible = true
  restart()
})

onShow(() => handleShow())
onHide(() => handleHide())

onBeforeUnmount(() => {
  disposed = true
  visible = false
  runToken++
  clearPending()
  clearTimeout(suppressClickTimer)
  measureController.dispose()
})

defineExpose<NoticeBarExpose>({ reset })
</script>

<style lang="scss">
@use './index.scss';
</style>
