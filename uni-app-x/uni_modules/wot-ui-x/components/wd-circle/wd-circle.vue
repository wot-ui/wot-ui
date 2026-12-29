<template>
  <view :class="['wd-circle', props.customClass]" :style="rootStyle">
    <canvas :id="canvasId" :style="canvasStyle" @ready="handleCanvasReady" />
    <!-- 旧版 text 非空时优先于默认插槽；空字符串仍走插槽分支。 -->
    <view class="wd-circle__content" :style="contentStyle">
      <text v-if="hasText" class="wd-circle__text" :style="textStyle">{{ props.text }}</text>
      <slot v-else />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import { addUnit, getStyleValue, styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { circleProps } from './types'
import {
  CIRCLE_DEFAULT_LAYER_COLOR,
  CIRCLE_DEFAULT_STROKE_WIDTH,
  drawCircle,
  normalizeCircleProgress,
  normalizeCircleSize,
  normalizeStrokeLinecap
} from './draw'
import { acquireCircleCanvas, createCircleCanvasId, readCirclePixelRatio, type CircleCanvas } from './canvas'
import { componentStyleToken } from '../../styles/theme'
import { useComponentTheme } from '../../styles/theme-role'
import { circleTheme } from './theme.generated'

defineOptions({ name: 'wd-circle', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(circleProps)
const instance = getCurrentInstance()
const { tokens: themeTokens } = useGlobalConfig()
const theme = useComponentTheme(circleTheme)

const hasText = computed(() => typeof props.text === 'string' && props.text.length > 0)
const canvasSize = computed(() => normalizeCircleSize(props.size))
/** 与旧版一致：字符串颜色同时作为根节点文字色；渐变对象回落到 text-main。 */
const rootColor = computed(
  () =>
    getStyleValue(props.customStyle, 'color') ||
    (typeof props.color === 'string' && props.color.length > 0 ? props.color : themeTokens.value['text-main'])
)
/** 旧 `circle-text-color` 默认是 currentColor，x 原生不能输出 currentColor，解析为根节点具体颜色。 */
const textColor = computed(() => {
  const value = themeTokens.value['circle-text-color']
  return value === 'currentColor' ? rootColor.value : value
})
const rootStyle = computed(() => `color:${rootColor.value};${props.customStyle}`)
let VALID_TEXT_SIZE_RE = /^(\d+(?:\.\d+)?|\.\d+)(px|rpx|upx|em|rem|vw|vh|vmin|vmax|%)?$/i
// #ifdef APP
// 官方 uni-app x 文档：App 原生端（Android/iOS/HarmonyOS）font-size 仅支持 px 与 rpx。
VALID_TEXT_SIZE_RE = /^(\d+(?:\.\d+)?|\.\d+)(px|rpx)?$/i
// #endif

function normalizeCircleTextColor(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeCircleTextSize(value: unknown): string {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? `${value}px` : ''
  }
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  const match = VALID_TEXT_SIZE_RE.exec(trimmed)
  if (!match) return ''
  const numeric = Number(match[1])
  if (!Number.isFinite(numeric) || numeric <= 0) return ''
  const unit = match[2] ? match[2].toLowerCase() : 'px'
  return `${match[1]}${unit}`
}

/** 文字节点的字号与行高已由 `.wd-circle__text` 的 SCSS 单层消费承担；未启用 CSS 的落点仍输出具体值。 */
const resolvedTextColor = computed(() => normalizeCircleTextColor(props.textColor) || textColor.value)
const resolvedTextSize = computed(() => normalizeCircleTextSize(props.textSize))
const textStyle = computed(() => {
  const style: Record<string, string> = {
    color: resolvedTextColor.value,
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value
  }
  if (resolvedTextSize.value) style['font-size'] = resolvedTextSize.value
  return styleToString(style)
})
/** 内容 view 是插槽文字的继承节点，没有组件变量落点，继续输出具体值。 */
const contentStyle = computed(
  () =>
    `color:${textColor.value};font-size:${componentStyleToken(
      themeTokens.value,
      'circle-text-font-size',
      'circle.text'
    )};line-height:${componentStyleToken(themeTokens.value, 'circle-text-line-height', 'circle.text')};`
)
const canvasStyle = computed(() => `width:${addUnit(canvasSize.value)};height:${addUnit(canvasSize.value)};`)
const canvasId = createCircleCanvasId()

/** 当前展示进度：动画中间值；文案仍使用 props.text，与旧版一致。 */
const displayed = ref(normalizeCircleProgress(props.modelValue))

let surface: CircleCanvas | null = null
let mounted = false
let destroyed = false
let initializing = false
let pageHidden = false
/** 卸载代次：所有异步回调据此判断是否还能绘制。 */
let lifecycle = 0
let initializeToken = 0
let drawVersion = 0
let animationToken = 0
let timer: ReturnType<typeof setTimeout> | null = null
let resizeSubscribed = false

watch(
  () => [props.modelValue, props.speed],
  () => applyTarget(props.modelValue),
  { flush: 'post' }
)

// 旧版只监听 modelValue/size/color：layerColor、fill、strokeWidth、cap、clockwise 变更后
// 必须等下一次 modelValue 变化才重绘。这里统一监听全部绘制属性并按最新值重绘（修复记录见 handoff）。
watch(
  () => [props.size, props.color, props.layerColor, props.fill, props.strokeWidth, props.strokeLinecap, props.clockwise],
  () => requestPaint(),
  { deep: true, flush: 'post' }
)

onMounted(() => {
  mounted = true
  // 旧版在 mounted 时把当前值直接落到展示值，首次渲染不做补间；同时吸收挂载前的 prop 变更。
  displayed.value = normalizeCircleProgress(props.modelValue)
  subscribeResize()
  ensureCanvas()
})

onHide(() => {
  pageHidden = true
  stopAnimation()
})

onShow(() => {
  pageHidden = false
  if (destroyed || !mounted || pageHidden) return
  const target = normalizeCircleProgress(props.modelValue)
  if (displayed.value !== target) displayed.value = target
  requestPaint()
})

onBeforeUnmount(() => {
  mounted = false
  destroyed = true
  lifecycle++
  initializeToken++
  drawVersion++
  stopAnimation()
  unsubscribeResize()
  if (surface) {
    surface.dispose()
    surface = null
  }
})

/** 按目标值开始补间；speed<=0 或 >1000 时直接绘制目标值（旧版语义）。 */
function applyTarget(value: number) {
  if (destroyed || !mounted) return
  stopAnimation()
  const target = normalizeCircleProgress(value)
  // 页面隐藏期间不排队补间：恢复可见时直接落到最新目标，避免回来后长时间追赶。
  if (pageHidden) {
    displayed.value = target
    return
  }
  if (!(props.speed > 0) || props.speed > 1000) {
    displayed.value = target
    requestPaint()
    return
  }
  if (displayed.value === target) {
    requestPaint()
    return
  }
  animateTo(target)
}

function animateTo(target: number) {
  const token = ++animationToken
  const interval = 1000 / props.speed
  const tick = () => {
    timer = null
    if (destroyed || token !== animationToken) return
    if (displayed.value === target) return
    const diff = target - displayed.value
    if (Math.abs(diff) <= 1) displayed.value = target
    else displayed.value += diff > 0 ? 1 : -1
    requestPaint()
    if (displayed.value !== target && !destroyed && token === animationToken) {
      timer = setTimeout(tick, interval)
    }
  }
  timer = setTimeout(tick, interval)
}

/** 停止补间并让旧 tick 失效；动画调度与卸载取消都走这里。 */
function stopAnimation() {
  animationToken++
  if (timer !== null) {
    clearTimeout(timer)
    timer = null
  }
}

/** 需要重绘：上下文未就绪时发起一次初始化，就绪后绘制最新状态。 */
function requestPaint() {
  if (destroyed || !mounted || pageHidden) return
  if (!surface || surface.disposed) {
    ensureCanvas()
    return
  }
  paint()
}

/**
 * 初始化上下文：
 * - 同一时间只允许一次初始化，避免重复创建竞争；
 * - 失败/超时在 catch 中结束，不留 pending；后续 props 变化或 @ready 可重试；
 * - 晚到回调通过 lifecycle/initializeToken 判定失效并 dispose。
 */
function ensureCanvas() {
  if (destroyed || !mounted || pageHidden || initializing || (surface && !surface.disposed)) return
  if (canvasSize.value <= 0) return
  initializing = true
  const token = lifecycle
  const request = ++initializeToken
  acquireCircleCanvas({
    id: canvasId,
    component: instance?.proxy,
    timeout: 1000,
    isCancelled: () => token !== lifecycle
  })
    .then((created) => {
      if (token !== lifecycle || destroyed || request !== initializeToken) {
        created.dispose()
        return
      }
      surface = created
      paint()
    })
    .catch((error) => {
      if (!destroyed) console.warn('[wot-ui-x/circle] Canvas 初始化失败', error)
    })
    .finally(() => {
      if (token === lifecycle && request === initializeToken) initializing = false
    })
}

/** 支付宝等平台要求 canvas 就绪后再取上下文；其他平台该事件不触发也不影响初始化。 */
function handleCanvasReady() {
  if (destroyed || !mounted || pageHidden) return
  if (!surface || surface.disposed) ensureCanvas()
}

/**
 * 绘制最新状态：先按当前尺寸与 DPR 重设位图，再重置变换并只 scale 一次。
 * 异步上下文到达后只读取调用时刻的 props，不补画过期目标。
 */
function paint() {
  if (destroyed || !mounted || pageHidden || !surface || surface.disposed) return
  const size = canvasSize.value
  if (size <= 0) return
  const target = surface
  const token = lifecycle
  const version = ++drawVersion
  try {
    target.prepare(size, readCirclePixelRatio())
    if (destroyed || token !== lifecycle || version !== drawVersion || target.disposed) return
    drawCircle(target.context, {
      size,
      strokeWidth: typeof props.strokeWidth === 'number' && Number.isFinite(props.strokeWidth) ? props.strokeWidth : CIRCLE_DEFAULT_STROKE_WIDTH,
      color: props.color,
      layerColor: typeof props.layerColor === 'string' && props.layerColor.length > 0 ? props.layerColor : CIRCLE_DEFAULT_LAYER_COLOR,
      fill: typeof props.fill === 'string' ? props.fill : '',
      strokeLinecap: normalizeStrokeLinecap(props.strokeLinecap),
      clockwise: props.clockwise !== false,
      progress: displayed.value
    })
  } catch (error) {
    console.warn('[wot-ui-x/circle] Canvas 绘制失败', error)
  }
}

/** 窗口变化（含浏览器缩放/旋屏）后 DPR 可能改变：重设位图并按新 DPR 重绘。 */
function subscribeResize() {
  try {
    if (typeof uni === 'undefined' || typeof uni.onWindowResize !== 'function') return
    uni.onWindowResize(handleWindowResize)
    resizeSubscribed = true
  } catch {
    resizeSubscribed = false
  }
}

function unsubscribeResize() {
  if (!resizeSubscribed) return
  resizeSubscribed = false
  try {
    if (typeof uni.offWindowResize === 'function') uni.offWindowResize(handleWindowResize)
  } catch {
    // 取消订阅失败不阻断卸载清理。
  }
}

function handleWindowResize() {
  requestPaint()
}
</script>

<style lang="scss">
@use './index.scss';
</style>
