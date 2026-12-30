<template>
  <view :class="rootClass" :style="rootStyle">
    <!-- 旧版 ::after 用真实节点承接：只覆盖面板下方背景，不拦截手柄与内容。 -->
    <view class="wd-floating-panel__background" :class="backgroundClass" :style="backgroundStyle" />

    <view
      class="wd-floating-panel__header"
      :class="headerClass"
      :style="headerStyle"
      @touchstart="handleTouchStart($event, 'header')"
      @touchmove="handleTouchMove($event)"
      @touchend="handleTouchEnd"
      @touchcancel="handleTouchEnd"
    >
      <view class="wd-floating-panel__header-bar" :class="barClass" :style="barStyle" />
    </view>

    <scroll-view
      class="wd-floating-panel__content"
      :class="contentClass"
      :direction="contentDirection"
      :show-scrollbar="props.showScrollbar"
      @scroll="handleScroll"
      @touchstart="handleTouchStart($event, 'content')"
      @touchmove="handleTouchMove($event)"
      @touchend="handleTouchEnd"
      @touchcancel="handleTouchEnd"
    >
      <view class="wd-floating-panel__content-inner">
        <slot />
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { onHide } from '@dcloudio/uni-app'
import { floatingPanelProps, type FloatingPanelGestureOwner, type FloatingPanelTouchZone } from './types'
import {
  FLOATING_PANEL_DEFAULT_MIN,
  clampFloatingPanelHeight,
  closestFloatingPanelAnchor,
  dampFloatingPanelHeight,
  formatFloatingPanelPx,
  normalizeFloatingPanelAnchors,
  parseFloatingPanelDuration,
  roundFloatingPanelValue
} from './values'
import {
  countFloatingPanelTouches,
  readFloatingPanelScrollTop,
  readFloatingPanelTouchPoint,
  stopFloatingPanelTouch,
  type FloatingPanelTouchEvent
} from './gesture'
import { readFloatingPanelViewport, subscribeFloatingPanelResize } from './viewport'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebFloatingPanelTheme } from '../../styles/generated/theme-web-floating-panel.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { floatingPanelTheme } from './theme.generated'

defineOptions({ name: 'wd-floating-panel', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(floatingPanelProps)
const emit = defineEmits<{
  'update:height': [value: number]
  'height-change': [payload: { height: number }]
}>()

let themeConfigContext:
  | ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebFloatingPanelTheme>>>
  | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebFloatingPanelTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(floatingPanelTheme, themeTokens)

const viewport = readFloatingPanelViewport()
const windowHeight = ref<number>(viewport.windowHeight)
const bottomInset = ref<number>(viewport.bottomInset)

const normalized = computed(() => normalizeFloatingPanelAnchors(props.anchors, windowHeight.value))
const anchors = computed(() => normalized.value.anchors)
const minHeight = computed(() => anchors.value[0] ?? FLOATING_PANEL_DEFAULT_MIN)
const maxHeight = computed(() => anchors.value[anchors.value.length - 1] ?? FLOATING_PANEL_DEFAULT_MIN)

/** 初始高度：显式 0 与旧版一样吸附到 anchors[0]；正数外部值按原值生效（只做非负/上限保护）。 */
function resolveInitialHeight(): number {
  const requested = typeof props.height === 'number' && Number.isFinite(props.height) ? props.height : 0
  if (requested === 0) return roundFloatingPanelValue(closestFloatingPanelAnchor(anchors.value, minHeight.value))
  return roundFloatingPanelValue(Math.max(0, Math.min(requested, maxHeight.value)))
}

const height = ref<number>(resolveInitialHeight())
if (height.value !== props.height) emit('update:height', height.value)

const dragging = ref<boolean>(false)
/** 仅内容区手势接管面板时禁用 scroll-view 滚动；头部拖动不改变内容滚动位置。 */
const contentDragging = ref<boolean>(false)
const scrollTop = ref<number>(0)

let gestureActive = false
let gestureOwner: FloatingPanelGestureOwner = 'none'
let directionLocked = false
let startX = 0
let startY = 0
let startHeight = 0

/** 只在新值真正变化时更新并发出 update:height，避免 move/吸附重复计数。 */
function applyHeight(value: number, notify = true): boolean {
  const next = roundFloatingPanelValue(Number.isFinite(value) ? value : minHeight.value)
  if (next === height.value) return false
  height.value = next
  if (notify) emit('update:height', next)
  return true
}

const durationMs = computed(() => parseFloatingPanelDuration(props.duration))
const transitionValue = computed(() => {
  if (dragging.value || durationMs.value === 0) return 'none'
  return `transform ${durationMs.value}ms cubic-bezier(0.18, 0.89, 0.32, 1.28)`
})

const atMax = computed(() => height.value >= maxHeight.value - 0.5)

/** 内容区手势接管面板时禁用 scroll-view 原生滚动，避免面板与内容同时跳。 */
const contentDirection = computed<'vertical' | 'none'>(() => {
  if (contentDragging.value) return 'none'
  return !props.contentDraggable || atMax.value ? 'vertical' : 'none'
})

const rootClass = computed(() => [
  'wd-floating-panel',
  props.safeAreaInsetBottom ? 'is-safe' : '',
  theme.class('bg-root').value,
  theme.class('radius-top-left').value,
  theme.class('radius-top-right').value,
  theme.class('z-index').value,
  props.customClass
])

// 背景保留旧 componentBackground 入口：未验收平台继续输出具体值或既有 var 回退。
function panelBackground(role: 'bg-root' | 'bg-background') {
  const background = theme.style(role).value
  if (!background['background-color']) return background
  const legacy = componentBackground(themeTokens.value, 'floating-panel-bg')
  return legacy.startsWith('var(') ? { 'background-color': legacy } : background
}

const rootStyle = computed(() => {
  const max = maxHeight.value
  const shown = height.value
  const style: Record<string, string> = {
    height: formatFloatingPanelPx(max),
    transform: `translateY(${formatFloatingPanelPx(max - shown)})`,
    transition: transitionValue.value,
    ...panelBackground('bg-root'),
    ...theme.style('radius-top-left').value,
    ...theme.style('radius-top-right').value,
    ...theme.style('z-index').value
  }
  if (props.safeAreaInsetBottom && bottomInset.value > 0) {
    style['padding-bottom'] = formatFloatingPanelPx(bottomInset.value)
  }
  return styleToString(style) + props.customStyle
})

// 原生不支持 vh，延长背景使用可随窗口变化更新的像素高度。
const backgroundClass = theme.class('bg-background').value
const backgroundStyle = computed(() => {
  const extent = windowHeight.value || maxHeight.value
  return styleToString({
    ...panelBackground('bg-background'),
    height: formatFloatingPanelPx(extent),
    bottom: formatFloatingPanelPx(-extent)
  })
})
const headerClass = theme.class('header-height').value
const headerStyle = computed(() => styleToString(theme.style('header-height').value))
const barClass = [theme.class('bar-width').value, theme.class('bar-height').value, theme.class('bar-bg').value, theme.class('bar-radius').value]
const barStyle = computed(() =>
  styleToString({
    ...theme.style('bar-width').value,
    ...theme.style('bar-height').value,
    ...theme.style('bar-bg').value,
    ...theme.style('bar-radius').value
  })
)
const contentClass = theme.class('content-bg').value
const contentStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('content-bg').value
  }
  // App 通过 scroll-view 的 direction 控制滚动，不输出 Web 触摸样式。
  // #ifndef APP
  style['touch-action'] = contentDirection.value === 'none' ? 'none' : 'pan-y'
  // #endif
  return styleToString(style)
})

/** 内容区起手所有权：不可拖 → 滚动；未到最大锚点 → 展开；已到最大且有余量 → 滚动。 */
function resolveContentOwner(): FloatingPanelGestureOwner {
  if (!props.contentDraggable) return 'content-scroll'
  if (!atMax.value) return 'content-panel'
  if (scrollTop.value > 0.5) return 'content-scroll'
  return 'pending'
}

function abortGesture() {
  gestureActive = false
  gestureOwner = 'none'
  directionLocked = false
  dragging.value = false
  contentDragging.value = false
}

function handleTouchStart(event: FloatingPanelTouchEvent, zone: FloatingPanelTouchZone) {
  if (gestureActive) abortGesture()
  if (countFloatingPanelTouches(event) !== 1) return
  const point = readFloatingPanelTouchPoint(event)
  if (!point) return
  gestureActive = true
  directionLocked = false
  startX = point.clientX
  startY = point.clientY
  startHeight = height.value
  gestureOwner = zone === 'header' ? 'header' : resolveContentOwner()
  dragging.value = gestureOwner === 'header' || gestureOwner === 'content-panel'
  contentDragging.value = zone === 'content' && gestureOwner === 'content-panel'
}

function handleTouchMove(event: FloatingPanelTouchEvent) {
  if (!gestureActive) return
  if (countFloatingPanelTouches(event) !== 1) {
    // 第二个触点出现时直接收手；不吸附、不发 height-change。
    abortGesture()
    return
  }
  const point = readFloatingPanelTouchPoint(event)
  if (!point) return
  const deltaX = point.clientX - startX
  const deltaY = point.clientY - startY

  if (gestureOwner === 'pending') {
    const horizontal = Math.abs(deltaX)
    const vertical = Math.abs(deltaY)
    if (horizontal < 6 && vertical < 6) return
    directionLocked = true
    if (horizontal > vertical) {
      gestureOwner = 'ignored'
      dragging.value = false
      return
    }
    gestureOwner = deltaY > 0 ? 'content-panel' : 'content-scroll'
    dragging.value = gestureOwner === 'content-panel'
    contentDragging.value = gestureOwner === 'content-panel'
  } else if (!directionLocked) {
    directionLocked = true
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) >= 6) {
      // 横向滑动不改变高度，也不在结束时吸附，避免误触。
      abortGesture()
      return
    }
  }

  if (gestureOwner !== 'header' && gestureOwner !== 'content-panel') return

  const raw = startHeight - deltaY
  const next = dampFloatingPanelHeight(raw, minHeight.value, maxHeight.value)
  if (!dragging.value) dragging.value = true
  applyHeight(next)
  stopFloatingPanelTouch(event)
}

function handleTouchEnd() {
  if (!gestureActive) return
  const owner = gestureOwner
  const start = startHeight
  gestureActive = false
  gestureOwner = 'none'
  directionLocked = false
  dragging.value = false
  contentDragging.value = false
  if (owner !== 'header' && owner !== 'content-panel') return

  const snapped = roundFloatingPanelValue(closestFloatingPanelAnchor(anchors.value, height.value))
  applyHeight(snapped)
  // 只有手势结束后的吸附高度不同于起点时才发；取消、无起点、重复结束都不补发。
  if (snapped !== roundFloatingPanelValue(start)) emit('height-change', { height: snapped })
}

function handleScroll(event: unknown) {
  const next = readFloatingPanelScrollTop(event)
  if (next !== null) scrollTop.value = next
}

watch(
  () => props.height,
  (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return
    const next = roundFloatingPanelValue(Math.min(Math.max(value, 0), maxHeight.value))
    applyHeight(next, false)
    if (next !== value) emit('update:height', next)
  }
)

/** 动态 anchors/窗口只做范围收敛，不静默吸附到最近点；下一次手势结束才吸附。 */
watch(
  () => [minHeight.value, maxHeight.value] as const,
  ([min, max]) => {
    const next = clampFloatingPanelHeight(height.value, min, max)
    applyHeight(next)
  }
)

const stopResize = subscribeFloatingPanelResize(() => {
  const next = readFloatingPanelViewport()
  if (next.windowHeight > 0) windowHeight.value = next.windowHeight
  if (next.bottomInset !== bottomInset.value) bottomInset.value = next.bottomInset
})

onHide(abortGesture)
onBeforeUnmount(() => {
  abortGesture()
  stopResize()
})
</script>

<style lang="scss">
@use './index.scss';
</style>
