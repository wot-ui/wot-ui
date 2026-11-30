<template>
  <view
    :class="['wd-swipe-action', props.customClass]"
    :style="props.customStyle"
    @click.stop="handleClick()"
    @touchstart="startDrag"
    @touchmove="onDrag"
    @touchend="endDrag"
    @touchcancel="endDrag"
  >
    <view class="wd-swipe-action__wrapper" :style="wrapperStyle">
      <view :id="leftId" class="wd-swipe-action__left" @click.stop="handleClick('left')">
        <slot name="left" />
      </view>
      <view class="wd-swipe-action__content"><slot /></view>
      <view :id="rightId" class="wd-swipe-action__right" @click.stop="handleClick('right')">
        <slot name="right" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import { readSwipeTouch, resolveSwipeAxis, stopHorizontalTouch, type SwipeAxis, type SwipeTouchEvent } from './gesture'
import { createSwipeActionWidthReader, readSwipeActionWidths, type SwipeActionWidths } from './measure'
import { nextSwipeActionUid } from './identity'
import { useSwipeActionGroup, type SwipeActionGroupHandle } from './group'
import { swipeActionProps, type SwipeActionClickEvent, type SwipeActionPosition, type SwipeActionReason, type SwipeActionStatus } from './types'

defineOptions({
  name: 'wd-swipe-action',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(swipeActionProps)
const emit = defineEmits<{
  click: [payload: SwipeActionClickEvent]
  'update:modelValue': [value: SwipeActionStatus]
}>()

const uid = nextSwipeActionUid()
const leftId = `wd-swipe-action-left-${uid}`
const rightId = `wd-swipe-action-right-${uid}`

const instance = getCurrentInstance()
const scope = instance?.proxy
const slots = useSlots()

const group = useSwipeActionGroup()
/** 注册对象只暴露关闭能力，不把组件实例或私有字段交给页面队列。 */
const groupHandle: SwipeActionGroupHandle = { close: () => close() }
let unregister = () => {}

const wrapperStyle = ref('')
const wrapperOffset = ref(0)
const originOffset = ref(0)

/** 位移缓存只用于拖动边界判断，程序展开必须使用最新一次有效测量。 */
const widths: SwipeActionWidths = { left: 0, right: 0 }
const reader = createSwipeActionWidthReader((done) => readSwipeActionWidths(scope, leftId, rightId, done))

let disposed = false
let ignoreClick = false
let gestureActive = false
let dragging = false
let axis: SwipeAxis = ''
let startX = 0
let startY = 0
let gestureRevision = 0
let stateRevision = 0
let expansionToken = 0
let expansionTimer: ReturnType<typeof setTimeout> | undefined
let closeToken = 0

/** 容器始终渲染以对齐旧版；是否可用仍要求插槽存在且测得正宽度。 */
function hasSide(side: 'left' | 'right') {
  return side === 'left' ? !!slots.left : !!slots.right
}

function updateWidths(next: SwipeActionWidths) {
  widths.left = hasSide('left') ? next.left : 0
  widths.right = hasSide('right') ? next.right : 0
}

function currentWidth(side: 'left' | 'right', measured: SwipeActionWidths | null) {
  if (!hasSide(side)) return 0
  if (measured) return side === 'left' ? measured.left : measured.right
  return side === 'left' ? widths.left : widths.right
}

/** 拖动前刷新缓存；不阻塞手势，缺失宽度按 0 处理。 */
function refreshWidths() {
  void reader.measure().then((next) => {
    if (disposed || !next) return
    updateWidths(next)
  })
}

function cancelExpansion() {
  expansionToken++
  if (expansionTimer !== undefined) {
    clearTimeout(expansionTimer)
    expansionTimer = undefined
  }
}

/**
 * 程序设置 left/right 时等待有效布局；零宽只重试有限次数，不提交展开。
 * 旧异步结果由 token/版本号丢弃，不覆盖后续手势或值。
 */
function requestExpansion(value: 'left' | 'right', attempt: number) {
  const token = ++expansionToken
  const revision = stateRevision
  void reader.measure().then((next) => {
    if (disposed || token !== expansionToken || revision !== stateRevision) return
    if (props.disabled || props.modelValue !== value) return
    if (next) updateWidths(next)
    const width = next ? (value === 'left' ? next.left : next.right) : 0
    if (width > 0 && hasSide(value)) {
      swipeMove(value === 'left' ? width : -width)
      return
    }
    if (attempt >= 3 || !hasSide(value)) return
    expansionTimer = setTimeout(() => {
      expansionTimer = undefined
      if (disposed || token !== expansionToken) return
      requestExpansion(value, attempt + 1)
    }, 50)
  })
}

function changeState(value: SwipeActionStatus, old?: SwipeActionStatus) {
  if (props.disabled) return
  cancelExpansion()
  stateRevision++
  if (value === 'close') {
    if (wrapperOffset.value === 0) return
    close('value', old)
    return
  }
  if (!hasSide(value)) return
  requestExpansion(value, 0)
}

function cancelPendingClose() {
  closeToken++
}

function swipeMove(offset = 0) {
  const normalized = Math.abs(offset) < 0.001 ? 0 : Math.round(offset * 1000) / 1000
  // 目标原生端统一使用 translateX；拖动中直接归零时长，避免过渡追赶手指。
  const duration = dragging ? '0s' : '.6s'
  wrapperStyle.value =
    `transform: translateX(${normalized}px); transition-property: transform; ` +
    `transition-duration: ${duration}; transition-timing-function: cubic-bezier(0.18, 0.89, 0.32, 1);`
  wrapperOffset.value = normalized
}

function startDrag(event: SwipeTouchEvent) {
  if (props.disabled) return
  const point = readSwipeTouch(event)
  if (!point) return
  cancelPendingClose()
  cancelExpansion()
  stateRevision++
  ignoreClick = false
  originOffset.value = wrapperOffset.value
  gestureActive = true
  gestureRevision++
  dragging = false
  axis = ''
  startX = point.clientX
  startY = point.clientY
  group?.closeOthers(groupHandle)
  refreshWidths()
}

function restartDrag(point: { clientX: number; clientY: number }) {
  originOffset.value = wrapperOffset.value
  startX = point.clientX
  startY = point.clientY
}

function onDrag(event: SwipeTouchEvent) {
  if (props.disabled || !gestureActive) return
  const point = readSwipeTouch(event)
  if (!point) return
  const deltaX = point.clientX - startX
  const deltaY = point.clientY - startY
  axis = resolveSwipeAxis(deltaX, deltaY, axis)
  if (axis !== 'horizontal') return

  stopHorizontalTouch(event)
  dragging = true
  // 与旧版 uni-h5 的 20px 点击抑制阈值一致，边界重置后仍保留。
  ignoreClick = ignoreClick || Math.abs(deltaX) >= 20

  const offset = originOffset.value + deltaX
  const leftWidth = currentWidth('left', null)
  const rightWidth = currentWidth('right', null)

  if ((leftWidth <= 0 && offset > 0) || (rightWidth <= 0 && offset < 0)) {
    swipeMove(0)
    restartDrag(point)
    return
  }
  if (leftWidth > 0 && offset >= leftWidth) {
    swipeMove(leftWidth)
    restartDrag(point)
    return
  }
  if (rightWidth > 0 && -offset >= rightWidth) {
    swipeMove(-rightWidth)
    restartDrag(point)
    return
  }
  swipeMove(offset)
}

function settleEnd(origin: number, currentOffset: number, measured: SwipeActionWidths | null) {
  const leftWidth = currentWidth('left', measured)
  const rightWidth = currentWidth('right', measured)
  const threshold = 0.3

  if (origin < 0 && currentOffset < 0 && currentOffset - origin < rightWidth * threshold) {
    swipeMove(-rightWidth)
    emit('update:modelValue', 'right')
    return
  }
  if (origin > 0 && currentOffset > 0 && origin - currentOffset < leftWidth * threshold) {
    swipeMove(leftWidth)
    emit('update:modelValue', 'left')
    return
  }
  if (rightWidth > 0 && origin >= 0 && currentOffset < 0 && Math.abs(currentOffset) > rightWidth * threshold) {
    swipeMove(-rightWidth)
    emit('update:modelValue', 'right')
    return
  }
  if (leftWidth > 0 && origin <= 0 && currentOffset > 0 && Math.abs(currentOffset) > leftWidth * threshold) {
    swipeMove(leftWidth)
    emit('update:modelValue', 'left')
    return
  }
  close('swipe')
}

function endDrag() {
  if (!gestureActive) return
  const revision = gestureRevision
  const revisionOfState = stateRevision
  const horizontal = dragging && axis === 'horizontal'
  const origin = originOffset.value
  const currentOffset = wrapperOffset.value
  gestureActive = false
  dragging = false
  axis = ''
  if (props.disabled || !horizontal) return

  void reader.measure().then((next) => {
    if (disposed || revision !== gestureRevision || revisionOfState !== stateRevision) return
    if (props.disabled) return
    if (next) updateWidths(next)
    settleEnd(origin, currentOffset, next)
  })
}

function cancelGesture() {
  gestureActive = false
  dragging = false
  axis = ''
  gestureRevision++
}

/**
 * 只有 beforeClose 明确允许才提交；同步抛错、异步拒绝、晚到结果都不关闭。
 * 连续请求以后一次为准，避免等待期间重复点击产生多次关闭/点击事件。
 */
function close(reason?: SwipeActionReason, position?: SwipeActionPosition, afterClose?: () => void) {
  if (disposed) return
  cancelExpansion()
  // 关闭会使仍在等待的拖动结算和展开测量过期，避免被组关闭后又被旧结果重新展开。
  stateRevision++
  cancelGesture()
  if (reason === 'swipe' && originOffset.value === 0) {
    swipeMove(0)
    return
  }

  let closePosition = position
  if (reason === 'swipe') {
    if (originOffset.value > 0) closePosition = 'left'
    else if (originOffset.value < 0) closePosition = 'right'
  }

  const token = ++closeToken
  const commit = () => {
    if (disposed || token !== closeToken) return
    swipeMove(0)
    if (props.modelValue !== 'close') emit('update:modelValue', 'close')
    if (disposed) return
    afterClose?.()
  }

  if (reason && closePosition) {
    let result: boolean | Promise<boolean>
    try {
      result = props.beforeClose ? props.beforeClose(reason, closePosition) : true
    } catch {
      return
    }
    if (result && typeof (result as Promise<boolean>).then === 'function') {
      ;(result as Promise<boolean>)
        .then((allowed) => {
          if (allowed) commit()
        })
        .catch(() => {})
      return
    }
    if (result) commit()
    return
  }
  commit()
}

function handleClick(position?: SwipeActionPosition) {
  if (props.disabled || ignoreClick || wrapperOffset.value === 0) return
  const clickPosition = position || 'inside'
  close('click', clickPosition, () => {
    emit('click', { value: clickPosition })
  })
}

watch(
  () => props.modelValue,
  (value, old) => {
    cancelPendingClose()
    changeState(value, old)
  }
)

watch(
  () => props.disabled,
  (value) => {
    if (!value) return
    cancelExpansion()
    stateRevision++
    if (!gestureActive) return
    const origin = originOffset.value
    gestureActive = false
    dragging = false
    axis = ''
    if (wrapperOffset.value !== origin) swipeMove(origin)
  }
)

onMounted(() => {
  unregister = group?.register(groupHandle) ?? unregister
  void nextTick().then(() => {
    if (disposed) return
    refreshWidths()
    changeState(props.modelValue)
  })
})

onBeforeUnmount(() => {
  disposed = true
  closeToken++
  cancelExpansion()
  reader.dispose()
  unregister()
  unregister = () => {}
  gestureActive = false
  dragging = false
  axis = ''
})

defineExpose({ close })
</script>

<style lang="scss">
@use './index.scss';
</style>
