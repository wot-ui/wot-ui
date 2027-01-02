<template>
  <view :class="['wd-slider', rootClass, props.customClass]" :style="rootStyle">
    <WotStyleResolver
      v-if="popoverTimingProbeEnabled && enterDurationCssEnabled"
      :key="enterDurationRevision"
      class="wd-slider__enter-duration-probe"
      :revision="enterDurationRevision"
      :properties="['transition-duration']"
      @resolved="onEnterDurationResolved"
    />
    <WotStyleResolver
      v-if="popoverTimingProbeEnabled && exitDurationCssEnabled"
      :key="exitDurationRevision"
      class="wd-slider__exit-duration-probe"
      :revision="exitDurationRevision"
      :properties="['transition-duration']"
      @resolved="onExitDurationResolved"
    />
    <WotStyleResolver
      v-if="popoverTimingProbeEnabled && enterEasingCssEnabled"
      :key="enterEasingRevision"
      class="wd-slider__enter-easing-probe"
      :revision="enterEasingRevision"
      :properties="['transition-timing-function']"
      @resolved="onEnterEasingResolved"
    />
    <WotStyleResolver
      v-if="popoverTimingProbeEnabled && exitEasingCssEnabled"
      :key="exitEasingRevision"
      class="wd-slider__exit-easing-probe"
      :revision="exitEasingRevision"
      :properties="['transition-timing-function']"
      @resolved="onExitEasingResolved"
    />
    <!-- 最小值文本；垂直时位于顶部 -->
    <text v-if="props.showExtremeValue" :class="['wd-slider__value', 'wd-slider__value--min', ...valueTokenClasses]" :style="valueStyle">
      {{ config.min }}
    </text>

    <view
      :class="['wd-slider__bar', barClass]"
      :style="barStyle"
      @click="handleBarClick"
      @touchstart="handleBarTouchStart"
      @mousedown="handleBarMouseDown"
    >
      <!-- 可滑动有效轨道：尺寸测量与 marks 定位都基于这一节点 -->
      <view :id="trackId" class="wd-slider__track" :style="trackStyle">
        <view
          v-for="(mark, index) in scaleList"
          :key="mark.key"
          :class="['wd-slider__scale-item', scaleItemClass(mark, index)]"
          :style="scaleItemStyle(mark, index)"
        >
          <view v-if="mark.label !== ''" :class="['wd-slider__scale-desc', scaleDescClass]" :style="scaleDescStyle">
            <text :class="['wd-slider__scale-desc-text', scaleDescTextClass]" :style="scaleDescTextStyle">{{ mark.label }}</text>
          </view>
        </view>
      </view>

      <!-- 进度条 -->
      <view :class="['wd-slider__line', lineClass]" :style="lineStyle" />

      <!-- 滑块层与轨道同尺寸，百分比位置与测量结果一致；左右两端使用独立处理函数，避免依赖模板额外参数 -->
      <view class="wd-slider__dots" :style="dotsStyle">
        <view
          :class="dotClass(0)"
          :style="dotStyle(0)"
          @touchstart="handleLeftTouchStart"
          @touchmove="handleTouchMove"
          @touchend="handleTouchEnd"
          @touchcancel="handleTouchEnd"
          @mousedown="handleLeftMouseDown"
        >
          <view v-if="shouldRenderPopover(0)" class="wd-slider__dot-popover" :class="popoverClass(0)" :style="popoverStyle(0)">
            <text :class="['wd-slider__dot-popover-text', popoverTextClass]" :style="popoverTextStyle">{{ dotDisplayValue(0) }}</text>
            <view class="wd-slider__dot-popover-arrow-clip" :style="popoverArrowClipStyle">
              <view :class="['wd-slider__dot-popover-arrow', popoverArrowClass]" :style="popoverArrowStyle" />
            </view>
          </view>
          <view :class="['wd-slider__dot-slider', dotSliderClass]" :style="dotSliderStyle">
            <wd-icon name="multiple-horizontal" :size="THUMB_ICON_SIZE" :color="THUMB_ICON_COLOR" />
          </view>
        </view>

        <view
          v-if="config.range"
          :class="dotClass(1)"
          :style="dotStyle(1)"
          @touchstart="handleRightTouchStart"
          @touchmove="handleTouchMove"
          @touchend="handleTouchEnd"
          @touchcancel="handleTouchEnd"
          @mousedown="handleRightMouseDown"
        >
          <view v-if="shouldRenderPopover(1)" class="wd-slider__dot-popover" :class="popoverClass(1)" :style="popoverStyle(1)">
            <text :class="['wd-slider__dot-popover-text', popoverTextClass]" :style="popoverTextStyle">{{ dotDisplayValue(1) }}</text>
            <view class="wd-slider__dot-popover-arrow-clip" :style="popoverArrowClipStyle">
              <view :class="['wd-slider__dot-popover-arrow', popoverArrowClass]" :style="popoverArrowStyle" />
            </view>
          </view>
          <view :class="['wd-slider__dot-slider', dotSliderClass]" :style="dotSliderStyle">
            <wd-icon name="multiple-horizontal" :size="THUMB_ICON_SIZE" :color="THUMB_ICON_COLOR" />
          </view>
        </view>
      </view>
    </view>

    <!-- 最大值文本；垂直时位于底部 -->
    <text v-if="props.showExtremeValue" :class="['wd-slider__value', 'wd-slider__value--max', ...valueTokenClasses]" :style="valueStyle">
      {{ config.max }}
    </text>
  </view>
</template>

<script setup lang="ts">
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { sliderProps, type SliderDragEvent, type SliderPopoverVisible, type SliderTheme, type SliderValue } from './types'
import {
  cloneSliderValue,
  isSameSliderValue,
  isSliderNumber,
  normalizeSliderRange,
  normalizeSliderValue,
  positionToSliderValue,
  resolveSliderConfig,
  resolveSliderScales,
  updateSliderValue,
  type SliderConfig,
  type SliderDiagnostic,
  type SliderScaleItem
} from './value'
import {
  isSliderPrimaryMouseButton,
  readSliderMousePoint,
  readSliderPointerPosition,
  readSliderTouchPoint,
  stopSliderPropagation,
  stopSliderTouch,
  type SliderTouchEvent,
  type SliderTouchPoint
} from './gesture'
import { createSliderMeasure, resolveSliderTrack, type SliderRect } from './measure'
import { createSliderId } from './id'
import { formatSliderPx, parseSliderPx, resolveSliderSpacing, roundSliderPx } from './style-length'
import { componentBackground, type ComponentCssToken, type ThemeToken } from '../../styles/theme'
import { useComponentTheme } from '../../styles/theme-role'
import { sliderTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({ name: 'wd-slider', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(sliderProps)
const effectiveDisabled = useFormDisabled(props)
const emit = defineEmits<{
  dragstart: [event: SliderDragEvent]
  dragmove: [event: SliderDragEvent]
  dragend: [event: SliderDragEvent]
  change: [value: SliderValue]
  'update:modelValue': [value: SliderValue]
}>()

interface SliderQueryNode {
  boundingClientRect: () => SliderQuery
}
interface SliderQuery {
  in: (scope: unknown) => SliderQuery
  select: (selector: string) => SliderQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface SliderHost {
  createSelectorQuery?: () => SliderQuery
}
declare const uni: SliderHost

/** 旧版 hardcode 的滑块图标参数，不属于组件令牌。 */
const THUMB_ICON_SIZE = '14px'
const THUMB_ICON_COLOR = '#868A9C'
/** 手势结束后合成 click 的抑制窗口；过期后普通点击恢复生效。 */
const CLICK_SUPPRESS_WINDOW = 400
/** 触摸结束后忽略浏览器合成 mouse 事件的时间窗口。 */
const TOUCH_MOUSE_GUARD_MS = 500

const isWebRuntime = (() => {
  let web = false
  // #ifdef WEB
  web = true
  // #endif
  // #ifdef H5
  web = true
  // #endif
  return web
})()

const themeTokens = useGlobalConfig().tokens
const theme = useComponentTheme(sliderTheme)
const roleBySignature = new Map(
  Object.entries(sliderTheme).map(([role, definition]) => [
    [definition.token, definition.consumer, definition.property, definition.selector].join('|'),
    role as keyof typeof sliderTheme
  ])
)
const roleFor = (name: ComponentCssToken, consumer: string, property: string, selector: string) =>
  roleBySignature.get([name, consumer, property, selector].join('|'))

const ENTER_DURATION_SELECTOR = '.wd-slider__enter-duration-probe'
const EXIT_DURATION_SELECTOR = '.wd-slider__exit-duration-probe'
const ENTER_EASING_SELECTOR = '.wd-slider__enter-easing-probe'
const EXIT_EASING_SELECTOR = '.wd-slider__exit-easing-probe'
const enterDurationCssEnabled = computed(() => enabled('slider-dot-popover-duration-enter', 'slider.popover', 'transition', ENTER_DURATION_SELECTOR))
const exitDurationCssEnabled = computed(() => enabled('slider-dot-popover-duration-exit', 'slider.popover', 'transition', EXIT_DURATION_SELECTOR))
const enterEasingCssEnabled = computed(() => enabled('slider-dot-popover-easing-enter', 'slider.popover', 'transition', ENTER_EASING_SELECTOR))
const exitEasingCssEnabled = computed(() => enabled('slider-dot-popover-easing-exit', 'slider.popover', 'transition', EXIT_EASING_SELECTOR))
const popoverTimingProbeEnabled = computed(() => {
  if (props.popoverVisible === 'never') return false
  return props.popoverVisible === 'always' || props.popoverVisible === 'normal'
})
const enterDurationRevision = computed(() =>
  JSON.stringify(['slider-dot-popover-duration-enter', themeTokens.value['slider-dot-popover-duration-enter'], enterDurationCssEnabled.value])
)
const exitDurationRevision = computed(() =>
  JSON.stringify(['slider-dot-popover-duration-exit', themeTokens.value['slider-dot-popover-duration-exit'], exitDurationCssEnabled.value])
)
const enterEasingRevision = computed(() =>
  JSON.stringify(['slider-dot-popover-easing-enter', themeTokens.value['slider-dot-popover-easing-enter'], enterEasingCssEnabled.value])
)
const exitEasingRevision = computed(() =>
  JSON.stringify(['slider-dot-popover-easing-exit', themeTokens.value['slider-dot-popover-easing-exit'], exitEasingCssEnabled.value])
)
const enterDurationBridge = useResolvedStyleProperty(
  'transition-duration',
  enterDurationRevision,
  computed(() => themeTokens.value['slider-dot-popover-duration-enter']),
  enterDurationCssEnabled
)
const exitDurationBridge = useResolvedStyleProperty(
  'transition-duration',
  exitDurationRevision,
  computed(() => themeTokens.value['slider-dot-popover-duration-exit']),
  exitDurationCssEnabled
)
const enterEasingBridge = useResolvedStyleProperty(
  'transition-timing-function',
  enterEasingRevision,
  computed(() => themeTokens.value['slider-dot-popover-easing-enter']),
  enterEasingCssEnabled
)
const exitEasingBridge = useResolvedStyleProperty(
  'transition-timing-function',
  exitEasingRevision,
  computed(() => themeTokens.value['slider-dot-popover-easing-exit']),
  exitEasingCssEnabled
)
function onEnterDurationResolved(values: Record<string, string>, revision?: string) {
  enterDurationBridge.onResolved(values, revision)
}
function onExitDurationResolved(values: Record<string, string>, revision?: string) {
  exitDurationBridge.onResolved(values, revision)
}
function onEnterEasingResolved(values: Record<string, string>, revision?: string) {
  enterEasingBridge.onResolved(values, revision)
}
function onExitEasingResolved(values: Record<string, string>, revision?: string) {
  exitEasingBridge.onResolved(values, revision)
}

/**
 * 普通视觉属性统一走令牌通道：SCSS 平坦 BEM 修饰类给出落点，未验收平台继续输出具体值内联回退，
 * 内联值与旧版等价，几何测量仍读具体令牌。
 */
function tokenClass(name: ComponentCssToken, consumer: string, property: string, selector: string, explicitStyle = '') {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.class(role, { explicit: explicitStyle }).value : ''
}
function fallback(name: ComponentCssToken, consumer: string, property: string, selector: string, concrete?: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.style(role, concrete ? { fallback: concrete } : undefined).value : {}
}
function enabled(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.enabled(role).value : false
}

function tokenPx(name: Extract<ThemeToken, `slider-${string}`>, fallback: number): number {
  const parsed = parseSliderPx(themeTokens.value[name])
  return parsed === null ? fallback : parsed
}

const config = computed<SliderConfig>(() =>
  resolveSliderConfig({
    min: props.min,
    max: props.max,
    step: props.step,
    range: props.range
  })
)

const resolvedTheme = computed<SliderTheme>(() => (props.theme === 'capsule' ? 'capsule' : 'default'))
const isVertical = computed(() => props.vertical)
const isInteractionDisabled = computed(() => effectiveDisabled.value || config.value.disabled)

const DIAGNOSTIC_MESSAGES: Record<SliderDiagnostic, string> = {
  'min-not-finite': '[wd-slider] min 不是有限数字，已回退 0',
  'max-not-finite': '[wd-slider] max 不是有限数字，已回退 100',
  'step-invalid': '[wd-slider] step 必须为大于 0 的有限数字，已回退 1',
  'max-less-than-min': '[wd-slider] max 小于 min，已禁用交互并把结果固定为 min'
}
const warnedMessages = new Set<string>()
function warnOnce(key: string, message: string) {
  if (warnedMessages.has(key)) return
  warnedMessages.add(key)
  console.warn(message)
}

watch(
  () => config.value.diagnostics,
  (diagnostics) => {
    for (const code of diagnostics) warnOnce(`config-${code}`, DIAGNOSTIC_MESSAGES[code])
  },
  { immediate: true }
)

const sliderId = createSliderId()
const trackId = `${sliderId}-track`
const instance = getCurrentInstance()
const scope = instance?.proxy

const trackSize = ref(0)
const isDragging = ref(false)
const touchIndex = ref(0)
const innerValue = ref<SliderValue>(normalizeSliderValue(props.modelValue, config.value))

let mounted = false
let disposed = false
let startValue: SliderValue = 0
let touchStartPoint: SliderTouchPoint | null = null
let touchTrackSize = 0
let activePointerKind: 'none' | 'touch' | 'mouse' = 'none'
let lastTouchTime = Number.NEGATIVE_INFINITY
let mouseButtonsTracked = false
let removeMouseListeners: (() => void) | null = null
let pendingExternalValue: SliderValue | null = null
let suppressClick = false
let suppressClickUntil = 0
let interactionVersion = 0

watch(
  () => props.modelValue,
  (value) => {
    const next = normalizeSliderValue(value, config.value)
    if (isSameSliderValue(next, innerValue.value)) {
      pendingExternalValue = null
      return
    }
    interactionVersion++
    if (isDragging.value) {
      pendingExternalValue = next
      return
    }
    innerValue.value = next
  },
  { deep: true }
)

/** update:modelValue 由内部 watcher 异步发出；dragstart/dragmove/change 才是同步事件。 */
watch(
  innerValue,
  (value) => {
    emit('update:modelValue', cloneSliderValue(value))
  },
  { deep: true }
)

/** 外部 model 的形状诊断：只在非法输入出现时提示一次，不改变父级值。 */
watch(
  () => props.modelValue,
  (value) => {
    const current = config.value
    if (current.range) {
      if (Array.isArray(value) && (value.length < 2 || !isSliderNumber(value[0]) || !isSliderNumber(value[1]))) {
        warnOnce('range-value-invalid', '[wd-slider] range 模式需要至少两个有限数字，已回退 [min, max]')
      }
      return
    }
    if (!isSliderNumber(value) && !(Array.isArray(value) && isSliderNumber(value[0]))) {
      warnOnce('single-value-invalid', '[wd-slider] 单滑块 modelValue 不是有限数字，已回退 min')
    }
  },
  { deep: true, immediate: true }
)

/** 边界、步长或范围模式变化：中断手势并按新配置规范化当前值。 */
watch([() => props.min, () => props.max, () => props.step, () => props.range], () => {
  interactionVersion++
  if (isDragging.value) abortGesture()
  measurement.invalidate()
  const next = normalizeSliderValue(innerValue.value, config.value)
  if (!isSameSliderValue(next, innerValue.value)) innerValue.value = next
})

/** 方向或风格切换会改变轨道尺寸，旧尺寸立即作废并重新测量。 */
watch(
  [() => props.vertical, resolvedTheme, () => themeTokens.value['slider-bar-height-vertical'], () => themeTokens.value['slider-capsule-track-inset']],
  () => {
    interactionVersion++
    if (isDragging.value) abortGesture()
    trackSize.value = 0
    if (mounted) initSlider()
  }
)

watch(isInteractionDisabled, (disabled) => {
  interactionVersion++
  if (disabled) abortGesture()
})

const hasMarks = computed(() => props.marks !== undefined && props.marks !== null)
const scaleList = computed<SliderScaleItem[]>(() => resolveSliderScales(props.marks, config.value))

/** 当前值统一成 [左, 右]；单滑块两项相同。 */
const currentRange = computed<[number, number]>(() => {
  if (config.value.range) return normalizeSliderRange(innerValue.value, config.value)
  const value = normalizeSliderValue(innerValue.value, config.value) as number
  return [value, value]
})

function percentOf(value: number): number {
  const current = config.value
  if (current.scope <= 0) return 0
  const percent = ((value - current.min) / current.scope) * 100
  return Number.isFinite(percent) ? percent : 0
}

function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0
  return `${Math.round(safe * 1e6) / 1e6}%`
}

/** 根节点令牌修饰类：禁用透明度与刻度预留空间；customStyle 命中同一属性时不叠加修饰类。 */
const rootTokenClasses = computed(() => {
  const classes: string[] = []
  if (isInteractionDisabled.value)
    classes.push(tokenClass('slider-opacity-disabled', 'slider.root', 'opacity', '.wd-slider--disabled', props.customStyle))
  if (hasMarks.value) {
    const capsule = resolvedTheme.value === 'capsule'
    const name: ComponentCssToken = capsule ? 'slider-marks-extra-capsule-padding' : 'slider-marks-extra-padding'
    const modifier = capsule ? 'marks-capsule-padding' : 'marks-padding'
    if (isVertical.value) classes.push(tokenClass(name, 'slider.root', 'padding-left', `.wd-slider--${modifier}-vertical`, props.customStyle))
    else classes.push(tokenClass(name, 'slider.root', 'padding-bottom', `.wd-slider--${modifier}`, props.customStyle))
  }
  return classes.filter(Boolean)
})

const rootClass = computed(() => {
  const classes = ['wd-slider', `wd-slider--theme-${resolvedTheme.value}`]
  if (isInteractionDisabled.value) classes.push('is-disabled')
  classes.push(isVertical.value ? 'wd-slider--vertical' : 'wd-slider--horizontal')
  if (hasMarks.value) classes.push('wd-slider--marks')
  if (props.showExtremeValue) classes.push('wd-slider--with-extreme')
  if (config.value.range) classes.push('is-range')
  classes.push(...rootTokenClasses.value)
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (isInteractionDisabled.value) Object.assign(style, fallback('slider-opacity-disabled', 'slider.root', 'opacity', '.wd-slider--disabled'))
  if (isVertical.value) style.height = themeTokens.value['slider-bar-height-vertical']
  else style['min-height'] = themeTokens.value['slider-dot-size']
  if (hasMarks.value) {
    const capsule = resolvedTheme.value === 'capsule'
    const name: ComponentCssToken = capsule ? 'slider-marks-extra-capsule-padding' : 'slider-marks-extra-padding'
    const modifier = capsule ? 'marks-capsule-padding' : 'marks-padding'
    if (isVertical.value) Object.assign(style, fallback(name, 'slider.root', 'padding-left', `.wd-slider--${modifier}-vertical`))
    else Object.assign(style, fallback(name, 'slider.root', 'padding-bottom', `.wd-slider--${modifier}`))
  }
  return styleToString(style) + props.customStyle
})

/** 气泡模式：未知值按 normal 处理；never 不渲染任何气泡节点。 */
const popoverMode = computed<SliderPopoverVisible>(() => {
  if (props.popoverVisible === 'always') return 'always'
  if (props.popoverVisible === 'never') return 'never'
  return 'normal'
})

const barClass = computed(() => {
  const capsule = resolvedTheme.value === 'capsule'
  const classes = ['wd-slider__bar', tokenClass('slider-bar-radius', 'slider.bar', 'border-radius', '.wd-slider__bar--radius')]
  if (!props.inactiveColor) classes.push(tokenClass('slider-bar-bg', 'slider.bar', 'background-color', '.wd-slider__bar--bg'))
  // 胶囊主题的轨道粗细：横向取 height，纵向取 width。
  if (capsule)
    classes.push(
      isVertical.value
        ? tokenClass('slider-bar-height-capsule', 'slider.bar', 'width', '.wd-slider__bar--capsule-vertical')
        : tokenClass('slider-bar-height-capsule', 'slider.bar', 'height', '.wd-slider__bar--capsule')
    )
  if (props.showExtremeValue)
    classes.push(
      isVertical.value
        ? tokenClass('slider-extreme-spacing', 'slider.bar', 'margin-top', '.wd-slider__bar--extreme-vertical')
        : tokenClass('slider-extreme-spacing', 'slider.bar', 'margin-left', '.wd-slider__bar--extreme')
    )
  if (isVertical.value) classes.push('wd-slider__bar--vertical')
  if (isInteractionDisabled.value) classes.push('is-disabled')
  return classes.filter(Boolean).join(' ')
})

const barStyle = computed(() => {
  const style: Record<string, string> = {
    ...fallback('slider-bar-radius', 'slider.bar', 'border-radius', '.wd-slider__bar--radius')
  }
  if (props.inactiveColor) style['background-color'] = props.inactiveColor
  else if (!enabled('slider-bar-bg', 'slider.bar', 'background-color', '.wd-slider__bar--bg'))
    style['background-color'] = componentBackground(themeTokens.value, 'slider-bar-bg')

  const theme = resolvedTheme.value
  const dotSize = tokenPx('slider-dot-size', 24)
  if (isVertical.value) {
    if (theme === 'capsule') {
      // 胶囊轨道宽度由令牌提供；内缩仍按具体令牌内联，属于几何适配。
      Object.assign(style, fallback('slider-bar-height-capsule', 'slider.bar', 'width', '.wd-slider__bar--capsule-vertical'))
      style.padding = `${themeTokens.value['slider-capsule-track-inset']} 0`
    } else {
      style.width = themeTokens.value['slider-bar-height']
      const margin = roundSliderPx(dotSize / 2)
      style['margin-left'] = formatSliderPx(margin)
      style['margin-right'] = formatSliderPx(margin)
    }
    if (props.showExtremeValue) {
      Object.assign(style, fallback('slider-extreme-spacing', 'slider.bar', 'margin-top', '.wd-slider__bar--extreme-vertical'))
      Object.assign(style, fallback('slider-extreme-spacing', 'slider.bar', 'margin-bottom', '.wd-slider__bar--extreme-vertical'))
    }
  } else {
    if (theme === 'capsule') {
      Object.assign(style, fallback('slider-bar-height-capsule', 'slider.bar', 'height', '.wd-slider__bar--capsule'))
      style.padding = `0 ${themeTokens.value['slider-capsule-track-inset']}`
    } else {
      style.height = themeTokens.value['slider-bar-height']
      const margin = roundSliderPx(dotSize / 2 - tokenPx('slider-bar-height', 2))
      style['margin-top'] = formatSliderPx(margin)
      style['margin-bottom'] = formatSliderPx(margin)
    }
    if (props.showExtremeValue) {
      Object.assign(style, fallback('slider-extreme-spacing', 'slider.bar', 'margin-left', '.wd-slider__bar--extreme'))
      Object.assign(style, fallback('slider-extreme-spacing', 'slider.bar', 'margin-right', '.wd-slider__bar--extreme'))
    }
  }
  return styleToString(style)
})

const trackStyle = computed(() => {
  if (resolvedTheme.value !== 'capsule') return ''
  const style: Record<string, string> = {}
  const inset = themeTokens.value['slider-capsule-track-inset']
  if (isVertical.value) {
    style.top = inset
    style.bottom = inset
  } else {
    style.left = inset
    style.right = inset
  }
  return styleToString(style)
})

const dotsStyle = computed(() => trackStyle.value)

const lineClass = computed(() => {
  const classes = [
    'wd-slider__line',
    tokenClass('slider-line-bg', 'slider.line', 'background-color', '.wd-slider__line--bg'),
    tokenClass('slider-bar-radius', 'slider.line', 'border-radius', '.wd-slider__line--radius')
  ]
  // 胶囊主题的进度条粗细：横向取 height，纵向取 width。
  if (resolvedTheme.value === 'capsule')
    classes.push(
      isVertical.value
        ? tokenClass('slider-line-height-capsule', 'slider.line', 'width', '.wd-slider__line--capsule-vertical')
        : tokenClass('slider-line-height-capsule', 'slider.line', 'height', '.wd-slider__line--capsule')
    )
  if (isInteractionDisabled.value) {
    // 状态类保留给使用者样式；主题落点用对应的令牌修饰类。
    classes.push('is-disabled')
    classes.push(tokenClass('slider-opacity-disabled', 'slider.line', 'opacity', '.wd-slider__line--disabled'))
  }
  if (!config.value.range) classes.push('wd-slider__line--single')
  return classes.filter(Boolean).join(' ')
})

const lineStyle = computed(() => {
  const current = config.value
  const [left, right] = currentRange.value
  const theme = resolvedTheme.value
  const style: Record<string, string> = {}
  // 公开 activeColor 继续优先于主题色。
  if (props.activeColor) style['background-color'] = props.activeColor
  else Object.assign(style, fallback('slider-line-bg', 'slider.line', 'background-color', '.wd-slider__line--bg'))
  Object.assign(style, fallback('slider-bar-radius', 'slider.line', 'border-radius', '.wd-slider__line--radius'))
  if (isInteractionDisabled.value) Object.assign(style, fallback('slider-opacity-disabled', 'slider.line', 'opacity', '.wd-slider__line--disabled'))

  if (isVertical.value) {
    if (theme === 'capsule')
      Object.assign(style, fallback('slider-line-height-capsule', 'slider.line', 'width', '.wd-slider__line--capsule-vertical'))
    else style.width = '100%'
    if (current.range) {
      const start = percentOf(left)
      style.top = formatPercent(start)
      style.height = formatPercent(Math.max(0, percentOf(right) - start))
    } else {
      style.top = '0%'
      style.height = formatPercent(percentOf(right))
    }
  } else {
    if (theme === 'capsule') Object.assign(style, fallback('slider-line-height-capsule', 'slider.line', 'height', '.wd-slider__line--capsule'))
    else style.height = '100%'
    if (current.range) {
      const start = percentOf(left)
      style.left = formatPercent(start)
      style.width = formatPercent(Math.max(0, percentOf(right) - start))
    } else {
      style.left = '0%'
      style.width = formatPercent(percentOf(right))
    }
  }
  return styleToString(style)
})

function dotClass(index: number): string {
  const classes = ['wd-slider__dot']
  if (config.value.range) classes.push(index === 0 ? 'wd-slider__dot--left' : 'wd-slider__dot--right')
  if (isInteractionDisabled.value) classes.push('is-disabled')
  return classes.join(' ')
}

function dotStyle(index: number): string {
  const percent = percentOf(config.value.range ? currentRange.value[index] : currentRange.value[0])
  const style: Record<string, string> = { transform: 'translate(-50%, -50%)' }
  if (isVertical.value) {
    style.top = formatPercent(percent)
    style.left = '50%'
  } else {
    style.left = formatPercent(percent)
    style.top = '50%'
  }
  return styleToString(style)
}

const dotSliderClass = computed(() =>
  [
    'wd-slider__dot-slider',
    tokenClass('slider-dot-bg', 'slider.dot', 'background-color', '.wd-slider__dot-slider--bg'),
    tokenClass('slider-dot-shadow', 'slider.dot', 'box-shadow', '.wd-slider__dot-slider--shadow')
  ].filter(Boolean)
)

const dotSliderStyle = computed(() =>
  styleToString({
    width: themeTokens.value['slider-dot-size'],
    height: themeTokens.value['slider-dot-size'],
    ...fallback('slider-dot-bg', 'slider.dot', 'background-color', '.wd-slider__dot-slider--bg'),
    'border-radius': '9999px',
    ...fallback('slider-dot-shadow', 'slider.dot', 'box-shadow', '.wd-slider__dot-slider--shadow'),
    transform: isVertical.value ? 'rotate(90deg)' : 'rotate(0deg)'
  })
)

function dotDisplayValue(index: number): number {
  const values = currentRange.value
  return config.value.range && isSliderNumber(values[index]) ? values[index] : values[0]
}

function isPopoverVisible(index: number): boolean {
  if (popoverMode.value === 'always') return true
  if (popoverMode.value === 'normal') return isDragging.value && touchIndex.value === index
  return false
}

function shouldRenderPopover(index: number): boolean {
  return popoverMode.value !== 'never' && (popoverMode.value === 'always' || index === 0 || config.value.range)
}

function popoverClass(index: number): string {
  const classes = ['wd-slider__dot-popover']
  if (isPopoverVisible(index)) classes.push('is-visible')
  return classes.join(' ')
}

function popoverStyle(index: number): string {
  const visible = isPopoverVisible(index)
  const dotSize = tokenPx('slider-dot-size', 24)
  const gap = tokenPx('slider-dot-popover-gap', 3)
  const style: Record<string, string> = {
    'flex-direction': isVertical.value ? 'row-reverse' : 'column',
    'z-index': '2',
    opacity: visible ? '1' : '0',
    transform: isVertical.value ? `translateY(-50%) scale(${visible ? 1 : 0})` : `translateX(-50%) scale(${visible ? 1 : 0})`,
    'transform-origin': isVertical.value ? 'left center' : 'center bottom',
    'pointer-events': visible ? 'auto' : 'none'
  }
  if (isVertical.value) {
    style.top = '50%'
    style.left = formatSliderPx(dotSize + gap)
  } else {
    style.bottom = formatSliderPx(dotSize + gap)
    style.left = '50%'
  }
  const duration = visible ? enterDurationBridge.value.value : exitDurationBridge.value.value
  const easing = visible ? enterEasingBridge.value.value : exitEasingBridge.value.value
  style.transition = `opacity ${duration} ${easing}, transform ${duration} ${easing}`
  return styleToString(style)
}

const popoverTextClass = computed(() =>
  [
    'wd-slider__dot-popover-text',
    tokenClass('slider-dot-popover-bg', 'slider.popover-text', 'background-color', '.wd-slider__dot-popover-text--bg'),
    tokenClass('slider-dot-popover-color', 'slider.popover-text', 'color', '.wd-slider__dot-popover-text--color'),
    tokenClass('slider-dot-popover-padding', 'slider.popover-text', 'padding', '.wd-slider__dot-popover-text--padding'),
    tokenClass('slider-dot-popover-radius', 'slider.popover-text', 'border-radius', '.wd-slider__dot-popover-text--radius'),
    tokenClass('slider-dot-popover-font-size', 'slider.popover-text', 'font-size', '.wd-slider__dot-popover-text--font-size'),
    tokenClass('slider-dot-popover-line-height', 'slider.popover-text', 'line-height', '.wd-slider__dot-popover-text--line-height')
  ].filter(Boolean)
)

const popoverTextStyle = computed(() =>
  styleToString({
    ...fallback('slider-dot-popover-bg', 'slider.popover-text', 'background-color', '.wd-slider__dot-popover-text--bg'),
    ...fallback('slider-dot-popover-color', 'slider.popover-text', 'color', '.wd-slider__dot-popover-text--color'),
    ...fallback('slider-dot-popover-padding', 'slider.popover-text', 'padding', '.wd-slider__dot-popover-text--padding'),
    ...fallback('slider-dot-popover-radius', 'slider.popover-text', 'border-radius', '.wd-slider__dot-popover-text--radius'),
    ...fallback('slider-dot-popover-font-size', 'slider.popover-text', 'font-size', '.wd-slider__dot-popover-text--font-size'),
    ...fallback('slider-dot-popover-line-height', 'slider.popover-text', 'line-height', '.wd-slider__dot-popover-text--line-height'),
    'white-space': 'nowrap'
  })
)

const popoverArrowClass = computed(() =>
  [
    'wd-slider__dot-popover-arrow',
    tokenClass('slider-dot-popover-bg', 'slider.popover-arrow', 'background-color', '.wd-slider__dot-popover-arrow--bg')
  ].filter(Boolean)
)

const popoverArrowClipStyle = computed(() => {
  const width = tokenPx('slider-dot-popover-arrow-width', 12)
  const height = tokenPx('slider-dot-popover-arrow-height', 6)
  return styleToString({
    width: formatSliderPx(isVertical.value ? height : width),
    height: formatSliderPx(isVertical.value ? width : height)
  })
})

const popoverArrowStyle = computed(() => {
  const width = tokenPx('slider-dot-popover-arrow-width', 12)
  const height = tokenPx('slider-dot-popover-arrow-height', 6)
  const size = roundSliderPx(width / Math.SQRT2)
  const scale = width > 0 ? (height * 2) / width : 0
  // 裁掉旋转方块靠近气泡的一半，避免露出菱形或与半透明气泡重叠叠色。
  return styleToString({
    width: formatSliderPx(size),
    height: formatSliderPx(size),
    ...fallback('slider-dot-popover-bg', 'slider.popover-arrow', 'background-color', '.wd-slider__dot-popover-arrow--bg'),
    left: formatSliderPx(isVertical.value ? height - size / 2 : (width - size) / 2),
    top: formatSliderPx(isVertical.value ? (width - size) / 2 : -size / 2),
    transform: `${isVertical.value ? 'scaleX' : 'scaleY'}(${scale}) rotate(45deg)`
  })
})

function isScaleActive(value: number): boolean {
  const [left, right] = currentRange.value
  return config.value.range ? value >= left && value <= right : value <= currentRange.value[0]
}

/** 刻度落点随主题分支切换：胶囊主题用胶囊修饰类，默认主题按激活态取底色修饰类。 */
function scaleItemClass(mark: SliderScaleItem, index: number): string {
  const theme = resolvedTheme.value
  const active = isScaleActive(mark.value)
  const classes = ['wd-slider__scale-item']
  if (theme === 'capsule') {
    // 首尾刻度保持透明，中间刻度才消费胶囊底色令牌。
    if (index !== 0 && index !== scaleList.value.length - 1)
      classes.push(tokenClass('slider-scale-capsule-bg', 'slider.scale', 'background-color', '.wd-slider__scale-item--capsule-bg'))
    classes.push(
      isVertical.value
        ? tokenClass('slider-scale-capsule-width', 'slider.scale', 'height', '.wd-slider__scale-item--capsule-width-vertical')
        : tokenClass('slider-scale-capsule-width', 'slider.scale', 'width', '.wd-slider__scale-item--capsule-width')
    )
    classes.push(tokenClass('slider-scale-capsule-border-radius', 'slider.scale', 'border-radius', '.wd-slider__scale-item--capsule-radius'))
  } else {
    classes.push(
      active
        ? tokenClass('slider-scale-bg-active', 'slider.scale', 'background-color', '.wd-slider__scale-item--bg-active')
        : tokenClass('slider-scale-bg', 'slider.scale', 'background-color', '.wd-slider__scale-item--bg')
    )
    classes.push(tokenClass('slider-scale-size', 'slider.scale', 'width', '.wd-slider__scale-item--size'))
    classes.push(tokenClass('slider-scale-border-radius', 'slider.scale', 'border-radius', '.wd-slider__scale-item--radius'))
  }
  if (active) classes.push('is-active')
  if (isInteractionDisabled.value) {
    classes.push('is-disabled')
    classes.push(tokenClass('slider-opacity-disabled', 'slider.scale', 'opacity', '.wd-slider__scale-item--disabled'))
  }
  return classes.filter(Boolean).join(' ')
}

function scaleItemStyle(mark: SliderScaleItem, index: number): string {
  const theme = resolvedTheme.value
  const style: Record<string, string> = {}
  if (theme === 'capsule') {
    const firstOrLast = index === 0 || index === scaleList.value.length - 1
    if (firstOrLast) style['background-color'] = 'transparent'
    else Object.assign(style, fallback('slider-scale-capsule-bg', 'slider.scale', 'background-color', '.wd-slider__scale-item--capsule-bg'))
  } else {
    Object.assign(
      style,
      isScaleActive(mark.value)
        ? fallback('slider-scale-bg-active', 'slider.scale', 'background-color', '.wd-slider__scale-item--bg-active')
        : fallback('slider-scale-bg', 'slider.scale', 'background-color', '.wd-slider__scale-item--bg')
    )
  }
  if (isInteractionDisabled.value)
    Object.assign(style, fallback('slider-opacity-disabled', 'slider.scale', 'opacity', '.wd-slider__scale-item--disabled'))

  if (isVertical.value) {
    if (theme === 'capsule') {
      style.top = formatPercent(mark.position)
      style.left = '0%'
      style.width = '100%'
      Object.assign(style, fallback('slider-scale-capsule-width', 'slider.scale', 'height', '.wd-slider__scale-item--capsule-width-vertical'))
      Object.assign(style, fallback('slider-scale-capsule-border-radius', 'slider.scale', 'border-radius', '.wd-slider__scale-item--capsule-radius'))
      style.transform = 'translateY(-50%)'
    } else {
      style.top = formatPercent(mark.position)
      style.left = '50%'
      Object.assign(style, fallback('slider-scale-size', 'slider.scale', 'width', '.wd-slider__scale-item--size'))
      Object.assign(style, fallback('slider-scale-size', 'slider.scale', 'height', '.wd-slider__scale-item--size'))
      Object.assign(style, fallback('slider-scale-border-radius', 'slider.scale', 'border-radius', '.wd-slider__scale-item--radius'))
      style.transform = 'translate(-50%, -50%)'
    }
  } else if (theme === 'capsule') {
    style.left = formatPercent(mark.position)
    style.top = '0%'
    Object.assign(style, fallback('slider-scale-capsule-width', 'slider.scale', 'width', '.wd-slider__scale-item--capsule-width'))
    style.height = '100%'
    Object.assign(style, fallback('slider-scale-capsule-border-radius', 'slider.scale', 'border-radius', '.wd-slider__scale-item--capsule-radius'))
    style.transform = 'translateX(-50%)'
  } else {
    style.left = formatPercent(mark.position)
    style.top = '50%'
    Object.assign(style, fallback('slider-scale-size', 'slider.scale', 'width', '.wd-slider__scale-item--size'))
    Object.assign(style, fallback('slider-scale-size', 'slider.scale', 'height', '.wd-slider__scale-item--size'))
    Object.assign(style, fallback('slider-scale-border-radius', 'slider.scale', 'border-radius', '.wd-slider__scale-item--radius'))
    style.transform = 'translate(-50%, -50%)'
  }
  return styleToString(style)
}

/** 刻度描述与极值文本的令牌落点：主题、方向、主题风格各自对应平坦修饰类。 */
const scaleDescLetterToken = computed<ComponentCssToken>(() =>
  resolvedTheme.value === 'capsule' ? 'slider-marks-desc-capsule-spacing' : 'slider-marks-desc-spacing'
)
const scaleDescLetterConcrete = computed(() => resolveSliderSpacing(themeTokens.value[scaleDescLetterToken.value]))
const scaleDescModifier = computed(() => (resolvedTheme.value === 'capsule' ? 'capsule-spacing' : 'spacing'))
const scaleDescProperty = computed(() => (isVertical.value ? 'right' : 'top'))
const scaleDescSelector = computed(() => `.wd-slider__scale-desc--${scaleDescModifier.value}${isVertical.value ? '-vertical' : ''}`)

const scaleDescClass = computed(() =>
  ['wd-slider__scale-desc', tokenClass(scaleDescLetterToken.value, 'slider.scale-desc', scaleDescProperty.value, scaleDescSelector.value)].filter(
    Boolean
  )
)

const scaleDescStyle = computed(() => {
  const style: Record<string, string> = {
    // 几何回退保留生成间距中的 calc 换算。
    ...fallback(scaleDescLetterToken.value, 'slider.scale-desc', scaleDescProperty.value, scaleDescSelector.value, scaleDescLetterConcrete.value)
  }
  if (isVertical.value) {
    style.top = '50%'
    style.transform = 'translateY(-50%)'
    style['text-align'] = 'right'
  } else {
    style.left = '50%'
    style.transform = 'translateX(-50%)'
    style['text-align'] = 'center'
  }
  return styleToString(style)
})

const scaleDescTextClass = computed(() =>
  [
    'wd-slider__scale-desc-text',
    tokenClass('slider-scale-desc-font-size', 'slider.scale-desc-text', 'font-size', '.wd-slider__scale-desc-text--font-size'),
    tokenClass('slider-scale-desc-line-height', 'slider.scale-desc-text', 'line-height', '.wd-slider__scale-desc-text--line-height'),
    tokenClass('slider-scale-desc-color', 'slider.scale-desc-text', 'color', '.wd-slider__scale-desc-text--color')
  ].filter(Boolean)
)

const scaleDescTextStyle = computed(() =>
  styleToString({
    ...fallback('slider-scale-desc-font-size', 'slider.scale-desc-text', 'font-size', '.wd-slider__scale-desc-text--font-size'),
    ...fallback('slider-scale-desc-line-height', 'slider.scale-desc-text', 'line-height', '.wd-slider__scale-desc-text--line-height'),
    ...fallback('slider-scale-desc-color', 'slider.scale-desc-text', 'color', '.wd-slider__scale-desc-text--color'),
    'white-space': 'nowrap'
  })
)

const valueTokenClasses = computed(() =>
  [
    tokenClass('slider-value-font-size', 'slider.value', 'font-size', '.wd-slider__value--font-size'),
    tokenClass('slider-value-color', 'slider.value', 'color', '.wd-slider__value--color')
  ].filter(Boolean)
)

const valueStyle = computed(() =>
  styleToString({
    ...fallback('slider-value-font-size', 'slider.value', 'font-size', '.wd-slider__value--font-size'),
    ...fallback('slider-value-color', 'slider.value', 'color', '.wd-slider__value--color')
  })
)

function toSliderRect(value: unknown): SliderRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  return {
    left: Number(source.left),
    top: Number(source.top),
    width: Number(source.width),
    height: Number(source.height)
  }
}

/** 只查询本实例内部轨道 id；不使用全局选择器，也不读取 Vue 私有字段。 */
function readSliderRect(done: (rect: SliderRect | null) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(scope)
    query.select('#' + trackId).boundingClientRect()
    query.exec((rects) => {
      const value = Array.isArray(rects) ? rects[0] : null
      done(toSliderRect(value))
    })
  } catch {
    done(null)
  }
}

const measurement = createSliderMeasure(readSliderRect)

function applyMeasurement(rect: SliderRect | null) {
  if (!mounted || disposed) return
  const track = resolveSliderTrack(rect, isVertical.value)
  trackSize.value = track ? track.size : 0
}

/** 公开 initSlider：初始隐藏、0 尺寸或布局变化后重新测量。 */
function initSlider() {
  if (!mounted || disposed) return
  void nextTick(() => {
    if (mounted && !disposed) void measurement.measure().then(applyMeasurement)
  })
}

function detachMouseListeners() {
  if (!removeMouseListeners) return
  const cleanup = removeMouseListeners
  removeMouseListeners = null
  cleanup()
}

function attachMouseListeners() {
  detachMouseListeners()
  if (!isWebRuntime || typeof window === 'undefined') return
  const onWindowMouseMove = (event: MouseEvent) => {
    if (!isDragging.value || activePointerKind !== 'mouse') return
    if (mouseButtonsTracked && (event.buttons & 1) === 0) {
      finishDrag('mouse')
      return
    }
    const mouseEvent = event as SliderTouchEvent
    moveDrag(mouseEvent, readSliderMousePoint(mouseEvent), 'mouse')
  }
  const onWindowMouseUp = (event: MouseEvent) => {
    if (!isDragging.value || activePointerKind !== 'mouse') return
    const mouseEvent = event as SliderTouchEvent
    const primaryReleased = isSliderPrimaryMouseButton(mouseEvent)
    const primaryLost = mouseButtonsTracked && (event.buttons & 1) === 0
    if (!primaryReleased && !primaryLost) return
    finishDrag('mouse')
  }
  const onWindowBlur = () => {
    finishDrag('mouse')
  }
  const onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.hidden) finishDrag('mouse')
  }
  window.addEventListener('mousemove', onWindowMouseMove)
  window.addEventListener('mouseup', onWindowMouseUp)
  window.addEventListener('blur', onWindowBlur)
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibilityChange)
  removeMouseListeners = () => {
    window.removeEventListener('mousemove', onWindowMouseMove)
    window.removeEventListener('mouseup', onWindowMouseUp)
    window.removeEventListener('blur', onWindowBlur)
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange)
  }
}

function abortGesture() {
  detachMouseListeners()
  activePointerKind = 'none'
  mouseButtonsTracked = false
  isDragging.value = false
  touchStartPoint = null
  pendingExternalValue = null
  suppressClick = true
  suppressClickUntil = Date.now() + CLICK_SUPPRESS_WINDOW
}

function applyPendingExternalValue() {
  if (pendingExternalValue === null) return
  const next = pendingExternalValue
  pendingExternalValue = null
  if (!isSameSliderValue(next, innerValue.value)) innerValue.value = next
}

function updateValue(value: SliderValue) {
  const next = updateSliderValue(value, config.value)
  if (!isSameSliderValue(next, innerValue.value)) innerValue.value = next
}

function beginDrag(index: number, point: SliderTouchPoint, kind: 'touch' | 'mouse') {
  activePointerKind = kind
  touchIndex.value = config.value.range ? index : 0
  isDragging.value = true
  startValue = cloneSliderValue(innerValue.value)
  touchStartPoint = point
  touchTrackSize = trackSize.value
  pendingExternalValue = null
  suppressClick = true
  suppressClickUntil = Number.POSITIVE_INFINITY
  emit('dragstart', { value: cloneSliderValue(innerValue.value) })
}

function moveDrag(event: SliderTouchEvent | null | undefined, point: SliderTouchPoint | null, kind: 'touch' | 'mouse') {
  if (!isDragging.value || activePointerKind !== kind || isInteractionDisabled.value) return
  if (!point || !touchStartPoint) return
  if (touchTrackSize <= 0) {
    stopSliderTouch(event)
    return
  }
  const delta = isVertical.value ? point.clientY - touchStartPoint.clientY : point.clientX - touchStartPoint.clientX
  if (!isSliderNumber(delta)) return
  stopSliderTouch(event)

  const current = config.value
  const diff = (delta / touchTrackSize) * current.scope
  let next = cloneSliderValue(startValue)
  if (current.range && Array.isArray(next)) {
    const target = Math.min(touchIndex.value, next.length - 1)
    const base = isSliderNumber(next[target]) ? next[target] : current.min
    next[target] = base + diff
  } else if (Array.isArray(next)) {
    next = (isSliderNumber(next[0]) ? next[0] : current.min) + diff
  } else {
    next = (isSliderNumber(next) ? next : current.min) + diff
  }

  updateValue(next)
  emit('dragmove', { value: cloneSliderValue(innerValue.value) })
}

function finishDrag(kind: 'touch' | 'mouse') {
  if (!isDragging.value || activePointerKind !== kind) return
  detachMouseListeners()
  activePointerKind = 'none'
  mouseButtonsTracked = false
  isDragging.value = false
  touchStartPoint = null
  suppressClick = true
  suppressClickUntil = Date.now() + CLICK_SUPPRESS_WINDOW
  emit('dragend', { value: cloneSliderValue(innerValue.value) })
  emit('change', cloneSliderValue(innerValue.value))
  applyPendingExternalValue()
}

/** 左右滑块使用独立入口，模板不传额外参数。 */
function handleLeftTouchStart(event: unknown) {
  handleTouchStart(event, 0)
}

function handleRightTouchStart(event: unknown) {
  handleTouchStart(event, 1)
}

function handleLeftMouseDown(event: unknown) {
  handleMouseDown(event, 0)
}

function handleRightMouseDown(event: unknown) {
  handleMouseDown(event, 1)
}

/** 触摸开始：尺寸有效后才创建手势；隐藏/零尺寸只请求重测，不伪造事件。 */
function handleTouchStart(event: unknown, index: number) {
  lastTouchTime = Date.now()
  const touchEvent = event as SliderTouchEvent | null | undefined
  if (isInteractionDisabled.value) return
  if (isDragging.value) return
  const point = readSliderTouchPoint(touchEvent)
  if (!point) return
  if (trackSize.value <= 0) {
    initSlider()
    return
  }
  interactionVersion++
  stopSliderPropagation(touchEvent)
  beginDrag(index, point, 'touch')
}

/** 触摸移动：按快照 + 位移换算；尺寸无效或坐标非有限时不发 dragmove。 */
function handleTouchMove(event: unknown) {
  lastTouchTime = Date.now()
  const touchEvent = event as SliderTouchEvent | null | undefined
  moveDrag(touchEvent, readSliderTouchPoint(touchEvent), 'touch')
}

/** 结束或取消：有效手势只收尾一次；重复 touchend 不再发事件。 */
function handleTouchEnd() {
  lastTouchTime = Date.now()
  finishDrag('touch')
}

/** Web 桌面鼠标开始拖动：忽略触摸后合成事件与非主键，并在 window 上捕获 move/up/blur。 */
function handleMouseDown(event: unknown, index: number) {
  const mouseEvent = event as SliderTouchEvent | null | undefined
  if (!isWebRuntime || isInteractionDisabled.value || isDragging.value) return
  if (Date.now() - lastTouchTime < TOUCH_MOUSE_GUARD_MS) return
  if (!isSliderPrimaryMouseButton(mouseEvent)) return
  const point = readSliderMousePoint(mouseEvent)
  if (!point) return
  if (trackSize.value <= 0) {
    initSlider()
    return
  }
  interactionVersion++
  stopSliderTouch(mouseEvent)
  mouseButtonsTracked = typeof mouseEvent?.buttons === 'number' && (mouseEvent.buttons & 1) === 1
  beginDrag(index, point, 'mouse')
  attachMouseListeners()
}

/** 新的轨道触摸是独立点击，不能被上一手势的防重时间窗吞掉。 */
function handleBarTouchStart() {
  lastTouchTime = Date.now()
  if (!isDragging.value) suppressClick = false
  interactionVersion++
}

/** Web 桌面下新的轨道鼠标按下是独立点击，不能被上一手势的防重时间窗吞掉。 */
function handleBarMouseDown(event: unknown) {
  if (!isWebRuntime || isDragging.value) return
  if (Date.now() - lastTouchTime < TOUCH_MOUSE_GUARD_MS) return
  if (!isSliderPrimaryMouseButton(event as SliderTouchEvent | null | undefined)) return
  suppressClick = false
  interactionVersion++
}

/** 手势后的合成 click 只吞一次且在时间窗内；时间窗外或普通点击照常处理。 */
function consumeSuppressedClick(): boolean {
  if (!suppressClick) return false
  suppressClick = false
  return Date.now() <= suppressClickUntil
}

/**
 * 轨道点击：用同一次测量拿到起点和长度；测量无效则不更新、不发 change。
 * 距离相等时更新左端，保持旧版 `distLeft <= distRight` 的选择。
 */
function handleBarClick(event: unknown) {
  const touchEvent = event as SliderTouchEvent | null | undefined
  // 禁用态不拦截点击：旧版根节点 pointer-events:none，点击会交给父级。
  if (isInteractionDisabled.value || !mounted || disposed) return
  stopSliderPropagation(touchEvent)
  if (consumeSuppressedClick()) return
  const pointer = readSliderPointerPosition(touchEvent, isVertical.value)
  if (pointer === null) return

  const version = ++interactionVersion
  void measurement.measure().then((rect) => {
    if (!mounted || disposed || isInteractionDisabled.value || version !== interactionVersion) return
    const track = resolveSliderTrack(rect, isVertical.value)
    if (!track) return
    trackSize.value = track.size
    const clickValue = positionToSliderValue(pointer - track.start, track.size, config.value)
    if (clickValue === null) return

    if (config.value.range) {
      const [left, right] = normalizeSliderRange(innerValue.value, config.value)
      const next: number[] = [left, right]
      if (Math.abs(clickValue - left) <= Math.abs(clickValue - right)) next[0] = clickValue
      else next[1] = clickValue
      updateValue(next)
    } else {
      updateValue(clickValue)
    }
    emit('change', cloneSliderValue(innerValue.value))
  })
}

onMounted(() => {
  mounted = true
  initSlider()
})

onBeforeUnmount(() => {
  disposed = true
  abortGesture()
  measurement.dispose()
})

defineExpose({ initSlider })
</script>

<style lang="scss">
@use './index.scss';
</style>
