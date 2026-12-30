<template>
  <view
    :class="['wd-fab', props.customClass]"
    :style="rootStyle"
    @click.stop="noop"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchCancel"
  >
    <view :id="triggerId" class="wd-fab__trigger-wrap">
      <!-- trigger slot 由使用方自行绑定 toggle/open/close；组件不自动切换，避免双切换。 -->
      <slot v-if="hasTriggerSlot" name="trigger" :disabled="props.disabled" />
      <wd-config-provider v-else :theme-vars="triggerThemeVars">
        <wd-button
          custom-class="wd-fab__trigger"
          :custom-style="triggerStyle"
          :icon="isActive ? props.activeIcon : props.inactiveIcon"
          :type="props.type"
          :disabled="props.disabled"
          size="large"
          round
          @click="handleClick"
        />
      </wd-config-provider>
    </view>

    <!-- 共享 Transition 的方向是百分比位移，不满足旧 Fab 的 40px 偏移；这里用局部 transition。 -->
    <view v-if="props.expandable && actionsMounted" :class="['wd-fab__actions', 'wd-fab__actions--' + fabDirection]" :style="actionsStyle">
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useSlots, watch } from 'vue'
import WdButton from '../wd-button/wd-button.vue'
import WdConfigProvider from '../wd-config-provider/wd-config-provider.vue'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebFabTheme } from '../../styles/generated/theme-web-fab.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import type { ConfigProviderThemeVars } from '../wd-config-provider/types'
import { fabProps, type FabDirection, type FabExpose } from './types'
import { clampFabPosition, normalizeFabGap, reanchorFabValue, resolveFabBounds, resolveFabPosition, resolveFabSnap, type FabBounds } from './geometry'
import { createFabMeasurement, readFabTriggerSize, readFabWindow, subscribeFabWindowResize } from './measure'
import { useFabGroup, type FabGroupHandle } from './group'
import { nextFabUid } from './id'
import { readFabTouch, stopFabTouch, type FabTouchEvent } from './gesture'
import {
  FAB_DRAG_THRESHOLD,
  FAB_MEASURE_RETRIES,
  FAB_MEASURE_TIMEOUT,
  FAB_RETRY_DELAY,
  FAB_TRANSITION_DURATION,
  FAB_TRIGGER_FALLBACK_SIZE
} from './local-tokens'

defineOptions({
  name: 'wd-fab',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(fabProps)
const emit = defineEmits<{
  (e: 'update:active', value: boolean): void
  (e: 'click'): void
}>()

const slots = useSlots()
const hasTriggerSlot = computed(() => !!slots.trigger)
const uid = nextFabUid()
const triggerId = `wd-fab-trigger-${uid}`

const instance = getCurrentInstance()
const scope = instance?.proxy
const group = useFabGroup()
/** 只暴露公开 close，组关闭其他实例时不经过私有字段。 */
const groupHandle: FabGroupHandle = { close: () => close() }
let unregister = () => {}

/** 旧版只有在 H5 把 windowTop 并入固定定位；原生窗口通常为 0。 */
const includeWindowTop = (() => {
  let include = false
  // #ifdef WEB
  include = true
  // #endif
  // #ifdef H5
  include = true
  // #endif
  return include
})()

/** Button 尺寸/图标全部走公开 props 与 themeVars，不 deep 内部节点。 */
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebFabTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebFabTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const triggerThemeVars = computed<ConfigProviderThemeVars>(() => ({
  buttonHeightLarge: tokens.value['fab-trigger-height'],
  buttonOnlyIconPaddingLarge: '0px',
  buttonSizeIconLarge: tokens.value['fab-trigger-icon-size']
}))
const triggerStyle = computed(() => `width:${tokens.value['fab-trigger-width']};`)

const isActive = ref(false)
const inited = ref(false)
const top = ref(0)
const left = ref(0)
const fabDirection = ref<FabDirection>(props.direction)
const snapping = ref(false)
const actionsMounted = ref(false)
const actionsShown = ref(false)

const viewport = { width: 0, height: 0 }
const bounds: FabBounds = { minTop: 0, minLeft: 0, maxTop: 0, maxLeft: 0 }
const triggerSize = { width: FAB_TRIGGER_FALLBACK_SIZE, height: FAB_TRIGGER_FALLBACK_SIZE }

let disposed = false
let mounted = false
let actionsTimer: ReturnType<typeof setTimeout> | undefined
let actionsVersion = 0
let retryTimer: ReturnType<typeof setTimeout> | undefined
let layoutRevision = 0
let layoutInFlight = false
let measureRetry = 0
let measuredOnce = false
let updateQueued = false
let skipNextUpdatedMeasure = false
let unsubscribeResize = () => {}

let gestureActive = false
let dragging = false
let dragged = false
let ignoreClick = false
let touchStartX = 0
let touchStartY = 0
let touchOffsetX = 0
let touchOffsetY = 0

const measurement = createFabMeasurement((done) => readFabTriggerSize(scope, triggerId, done), FAB_MEASURE_TIMEOUT)

watch(
  () => props.active,
  (value) => {
    isActive.value = value
  },
  { immediate: true }
)

watch(
  () => props.direction,
  (value) => {
    fabDirection.value = value
  }
)

watch(isActive, (value) => {
  syncActions(value)
  if (value) group?.closeOthers(groupHandle)
})

watch(
  () => props.expandable,
  (value) => {
    if (!value) {
      clearActionsTimer()
      actionsMounted.value = false
      actionsShown.value = false
      return
    }
    syncActions(isActive.value)
  }
)

watch(
  () => props.position,
  () => {
    dragged = false
    if (mounted && !disposed) void relayout('position')
  }
)

watch(
  () => props.gap,
  () => {
    if (mounted && !disposed) void relayout('bounds')
  },
  { deep: true }
)

const rootStyle = computed(() => {
  const zIndex = props.zIndex ?? Number(tokens.value['fab-z-index'])
  return (
    styleToString({
      top: `${top.value}px`,
      left: `${left.value}px`,
      'z-index': String(zIndex),
      transition: snapping.value ? 'all ease 0.3s' : 'none',
      visibility: inited.value ? 'visible' : 'hidden'
    }) + props.customStyle
  )
})

const actionsStyle = computed(() => {
  const horizontal = fabDirection.value === 'left' || fabDirection.value === 'right'
  const offset = tokens.value['fab-transition-offset']
  const identity = horizontal ? 'translateX(0px)' : 'translateY(0px)'
  let hidden = identity
  if (!actionsShown.value) {
    if (fabDirection.value === 'top') hidden = `translateY(${offset})`
    else if (fabDirection.value === 'bottom') hidden = `translateY(-${offset})`
    else if (fabDirection.value === 'left') hidden = `translateX(${offset})`
    else hidden = `translateX(-${offset})`
  }
  return (
    `padding:${horizontal ? '0 ' + tokens.value['fab-actions-padding'] : tokens.value['fab-actions-padding'] + ' 0'};` +
    `opacity:${actionsShown.value ? 1 : 0};transform:${hidden};` +
    `transition-property:opacity,transform;transition-duration:${FAB_TRANSITION_DURATION}ms;` +
    'transition-timing-function:cubic-bezier(0.4, 0, 0.2, 1);'
  )
})

function noop() {}

function clearActionsTimer() {
  actionsVersion++
  if (actionsTimer === undefined) return
  clearTimeout(actionsTimer)
  actionsTimer = undefined
}

function clearRetryTimer() {
  if (retryTimer === undefined) return
  clearTimeout(retryTimer)
  retryTimer = undefined
}

/** nextTick 只刷新 Vue；挂载后另留绘制间隔，让原生提交隐藏起始态再过渡。 */
function syncActions(active: boolean) {
  clearActionsTimer()
  const version = actionsVersion
  if (!props.expandable) {
    actionsMounted.value = false
    actionsShown.value = false
    return
  }
  if (active) {
    actionsMounted.value = true
    void nextTick(() => {
      if (disposed || version !== actionsVersion || !isActive.value || !props.expandable) return
      actionsTimer = setTimeout(() => {
        actionsTimer = undefined
        if (disposed || version !== actionsVersion || !isActive.value || !props.expandable) return
        actionsShown.value = true
      }, 32)
    })
    return
  }
  actionsShown.value = false
  if (!actionsMounted.value) return
  actionsTimer = setTimeout(() => {
    actionsTimer = undefined
    if (disposed) return
    actionsMounted.value = false
  }, FAB_TRANSITION_DURATION)
}

function scheduleRetry() {
  if (measureRetry >= FAB_MEASURE_RETRIES) return
  measureRetry++
  clearRetryTimer()
  retryTimer = setTimeout(() => {
    retryTimer = undefined
    if (disposed || !mounted) return
    void relayout('bounds')
  }, FAB_RETRY_DELAY)
}

/**
 * 每次布局都重新读窗口并测量触发器。
 * 首次失败用 56 保证可用，但保留“未测到真实尺寸”的状态并有限重试；
 * 已成功测量后瞬时失败保留上次尺寸。旧请求由 layoutRevision 丢弃，迟到结果不覆盖新位置。
 */
async function relayout(mode: 'position' | 'bounds') {
  if (disposed || !mounted) return
  const revision = ++layoutRevision
  layoutInFlight = true
  const windowInfo = readFabWindow(includeWindowTop)
  const measured = await measurement.measure()
  if (disposed || revision !== layoutRevision) return
  layoutInFlight = false
  applyLayout(windowInfo, measured, mode)
}

function applyLayout(windowInfo: ReturnType<typeof readFabWindow>, measured: { width: number; height: number } | null, mode: 'position' | 'bounds') {
  const previous = { ...bounds }
  viewport.width = windowInfo.width
  viewport.height = windowInfo.height
  if (measured) {
    triggerSize.width = measured.width
    triggerSize.height = measured.height
    measuredOnce = true
  } else if (!measuredOnce) {
    // 首次失败才使用旧版 56 兜底；已成功测量过时保留上次真实尺寸，避免瞬时失败造成跳动。
    triggerSize.width = FAB_TRIGGER_FALLBACK_SIZE
    triggerSize.height = FAB_TRIGGER_FALLBACK_SIZE
  }

  const nextBounds = resolveFabBounds(windowInfo, normalizeFabGap(props.gap), triggerSize)
  bounds.minTop = nextBounds.minTop
  bounds.minLeft = nextBounds.minLeft
  bounds.maxTop = nextBounds.maxTop
  bounds.maxLeft = nextBounds.maxLeft

  if (!inited.value || mode === 'position' || !dragged) {
    const point = resolveFabPosition(props.position, bounds)
    top.value = point.top
    left.value = point.left
  } else {
    top.value = reanchorFabValue(top.value, previous.minTop, previous.maxTop, bounds.minTop, bounds.maxTop)
    left.value = reanchorFabValue(left.value, previous.minLeft, previous.maxLeft, bounds.minLeft, bounds.maxLeft)
  }

  if (!inited.value) {
    skipNextUpdatedMeasure = true
    inited.value = true
  }
  if (measured) {
    measureRetry = 0
    clearRetryTimer()
  } else {
    scheduleRetry()
  }
}

function handleClick() {
  if (props.disabled) return
  // 拖动结束后的合成 click 只吞一次；下一次 touchstart 会重新允许普通点击。
  if (ignoreClick) {
    ignoreClick = false
    return
  }
  if (!props.expandable) {
    emit('click')
    return
  }
  isActive.value = !isActive.value
  emit('update:active', isActive.value)
}

/** 公开展开；不受 disabled 限制，重复调用仍派发事件（与旧版一致）。 */
function open() {
  if (disposed) return
  isActive.value = true
  emit('update:active', true)
}

/** 公开收起；不受 disabled 限制，重复调用仍派发事件（与旧版一致）。 */
function close() {
  if (disposed) return
  isActive.value = false
  emit('update:active', false)
}

function handleTouchStart(event: FabTouchEvent) {
  if (!props.draggable || gestureActive) return
  const point = readFabTouch(event)
  if (!point) return
  ignoreClick = false
  gestureActive = true
  dragging = false
  snapping.value = false
  touchStartX = point.clientX
  touchStartY = point.clientY
  touchOffsetX = point.clientX - left.value
  touchOffsetY = point.clientY - top.value
}

function handleTouchMove(event: FabTouchEvent) {
  if (!props.draggable || !gestureActive) return
  const point = readFabTouch(event)
  if (!point) return

  const moved = Math.abs(point.clientX - touchStartX) >= FAB_DRAG_THRESHOLD || Math.abs(point.clientY - touchStartY) >= FAB_DRAG_THRESHOLD
  if (moved) {
    dragging = true
    dragged = true
    ignoreClick = true
    stopFabTouch(event)
  }

  const pointPosition = clampFabPosition(point.clientX - touchOffsetX, point.clientY - touchOffsetY, bounds)
  left.value = pointPosition.left
  top.value = pointPosition.top
}

function handleTouchEnd() {
  if (!props.draggable || !gestureActive) return
  gestureActive = false
  dragging = false
  const previousLeft = left.value
  const snap = resolveFabSnap(previousLeft, triggerSize.width, viewport.width, bounds)
  left.value = snap.left
  if (snap.left !== previousLeft) dragged = true
  fabDirection.value = snap.direction
  snapping.value = true
}

/** 系统取消只结束手势，不吸边、不改变方向；合成 click 仍由 ignoreClick 吞掉。 */
function handleTouchCancel() {
  if (!props.draggable || !gestureActive) return
  gestureActive = false
  dragging = false
  snapping.value = false
}

onMounted(() => {
  mounted = true
  unregister = group?.register(groupHandle) ?? unregister
  if (isActive.value) group?.closeOthers(groupHandle)
  unsubscribeResize = subscribeFabWindowResize(() => {
    if (disposed || !mounted) return
    void relayout('bounds')
  })
  syncActions(isActive.value)
  void relayout('position')
})

onUpdated(() => {
  if (disposed || !mounted || dragging || !inited.value || layoutInFlight) return
  if (skipNextUpdatedMeasure) {
    skipNextUpdatedMeasure = false
    return
  }
  if (updateQueued) return
  updateQueued = true
  void nextTick(() => {
    updateQueued = false
    if (disposed || dragging || !inited.value || layoutInFlight) return
    void relayout('bounds')
  })
})

onBeforeUnmount(() => {
  disposed = true
  mounted = false
  layoutRevision++
  layoutInFlight = false
  gestureActive = false
  dragging = false
  clearActionsTimer()
  clearRetryTimer()
  measurement.dispose()
  unsubscribeResize()
  unsubscribeResize = () => {}
  unregister()
  unregister = () => {}
  actionsMounted.value = false
  actionsShown.value = false
})

defineExpose<FabExpose>({ open, close })
</script>

<style lang="scss">
@use './index.scss';
</style>
