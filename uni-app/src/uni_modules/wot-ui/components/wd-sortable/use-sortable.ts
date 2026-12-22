import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  DEFAULT_SORTABLE_ANIMATION_DURATION,
  DEFAULT_SORTABLE_LONGPRESS_DELAY,
  clampSortableDragY,
  createSortableSnapshot,
  isSortableSnapshotChanged,
  normalizeSortableDuration,
  normalizeSortableGap,
  normalizeSortableItemHeight,
  reorderSortableList,
  resolveSortableContainerHeight,
  resolveSortableEntries,
  resolveSortableItemY,
  resolveSortableStep,
  resolveSortableTargetIndex,
  resolveSortableVisualIndex,
  type SortableSnapshot
} from './engine'
import {
  SORTABLE_DRAG_SLOP,
  SORTABLE_LONGPRESS_SLOP,
  SORTABLE_TOUCH_MOUSE_GUARD_MS,
  countSortableTouches,
  hasExceededSlop,
  isHorizontalSwipe,
  isSortablePrimaryMouseButton,
  readSortablePoint,
  stopSortableEvent,
  triggerSortableVibrate,
  type SortableGestureEvent
} from './gesture'
import type {
  SortableCancelPayload,
  SortableCancelReason,
  SortableChangePayload,
  SortableDragEndPayload,
  SortableDragMovePayload,
  SortableDragStartPayload,
  SortableEntry,
  SortableItem,
  SortableItemClickPayload,
  SortableProps
} from './types'

export interface SortableEmitHandlers {
  updateModelValue: (list: SortableItem[]) => void
  change: (payload: SortableChangePayload) => void
  dragStart: (payload: SortableDragStartPayload) => void
  dragMove: (payload: SortableDragMovePayload) => void
  dragEnd: (payload: SortableDragEndPayload) => void
  cancel: (payload: SortableCancelPayload) => void
  itemClick: (payload: SortableItemClickPayload) => void
}

type PointerKind = 'none' | 'touch' | 'mouse'
type GesturePhase = 'idle' | 'pending' | 'dragging'

const SYNTHETIC_CLICK_GUARD_MS = 400

export function useSortable(props: SortableProps, handlers: SortableEmitHandlers) {
  const entries = computed<SortableEntry[]>(() => resolveSortableEntries(props.modelValue, props.itemKey))
  const itemHeight = computed(() => normalizeSortableItemHeight(props.itemHeight))
  const gap = computed(() => normalizeSortableGap(props.gap))
  const step = computed(() => resolveSortableStep(itemHeight.value, gap.value))
  const longpressDelay = computed(() => normalizeSortableDuration(props.longpressDelay, DEFAULT_SORTABLE_LONGPRESS_DELAY))
  const animationDuration = computed(() => normalizeSortableDuration(props.animationDuration, DEFAULT_SORTABLE_ANIMATION_DURATION))
  const containerHeight = computed(() => resolveSortableContainerHeight(entries.value.length, itemHeight.value, gap.value))

  const activeIndex = ref<number>(-1)
  const targetIndex = ref<number>(-1)
  const dragY = ref<number>(0)
  const isDragging = computed(() => activeIndex.value >= 0)

  let phase: GesturePhase = 'idle'
  let pointerKind: PointerKind = 'none'
  let pendingIndex = -1
  let startX = 0
  let startY = 0
  let dragSnapshot: SortableSnapshot | null = null
  let dragSessionId = 0
  let longpressTimer: ReturnType<typeof setTimeout> | undefined
  let ignoreClick = false
  let ignoreClickTimer: ReturnType<typeof setTimeout> | undefined
  let lastTouchTime = 0
  let committingReorder = false
  let removeMouseListeners: (() => void) | null = null

  function clearLongpressTimer() {
    if (longpressTimer !== undefined) {
      clearTimeout(longpressTimer)
      longpressTimer = undefined
    }
  }

  function clearIgnoreClick() {
    ignoreClick = false
    if (ignoreClickTimer !== undefined) {
      clearTimeout(ignoreClickTimer)
      ignoreClickTimer = undefined
    }
  }

  function scheduleIgnoreClickReset() {
    if (ignoreClickTimer !== undefined) {
      clearTimeout(ignoreClickTimer)
    }
    ignoreClickTimer = setTimeout(() => {
      ignoreClickTimer = undefined
      ignoreClick = false
    }, SYNTHETIC_CLICK_GUARD_MS)
  }

  function detachMouseListeners() {
    if (removeMouseListeners) {
      removeMouseListeners()
      removeMouseListeners = null
    }
  }

  function resetInternalState() {
    dragSessionId += 1
    clearLongpressTimer()
    detachMouseListeners()
    phase = 'idle'
    pointerKind = 'none'
    pendingIndex = -1
    dragSnapshot = null
    activeIndex.value = -1
    targetIndex.value = -1
    dragY.value = 0
  }

  function getActiveEntry(): SortableEntry | null {
    const idx = activeIndex.value
    if (idx < 0 || idx >= entries.value.length) return null
    return entries.value[idx]
  }

  function enterDragging(index: number, deltaY = 0) {
    if (props.disabled || index < 0 || index >= entries.value.length) {
      resetInternalState()
      return
    }
    const entry = entries.value[index]
    const sessionId = ++dragSessionId
    phase = 'dragging'
    clearIgnoreClick()
    if (!props.handle || pointerKind === 'mouse') {
      ignoreClick = true
    }
    activeIndex.value = index
    dragY.value = clampSortableDragY(index, deltaY, entries.value.length, itemHeight.value, gap.value)
    targetIndex.value = resolveSortableTargetIndex(dragY.value, entries.value.length, itemHeight.value, gap.value)

    if (props.vibrate) {
      triggerSortableVibrate()
    }

    handlers.dragStart({
      index,
      item: entry.item,
      key: entry.rawKey
    })

    // 若 drag-start 回调同步取消了拖拽或触发外部中断，不再发出过期/无效的初始 drag-move
    if (deltaY !== 0 && phase === 'dragging' && dragSessionId === sessionId && activeIndex.value === index) {
      handlers.dragMove({
        oldIndex: index,
        newIndex: targetIndex.value,
        offsetY: dragY.value,
        item: entry.item,
        key: entry.rawKey
      })
    }
  }

  function cancelDrag(reason: SortableCancelReason) {
    if (phase === 'idle') return

    const wasDragging = phase === 'dragging'
    const shouldGuardClick = wasDragging && (!props.handle || pointerKind === 'mouse')
    const canceledIndex = activeIndex.value
    const canceledItem = dragSnapshot?.items[canceledIndex] as SortableItem | undefined
    const currentEntry = canceledIndex >= 0 && canceledIndex < entries.value.length ? entries.value[canceledIndex] : null
    const fallbackItem = canceledItem ?? currentEntry?.item
    const fallbackKey =
      currentEntry && currentEntry.item === fallbackItem
        ? currentEntry.rawKey
        : dragSnapshot?.rawKeys[canceledIndex] ?? `__sortable_index_${canceledIndex}`

    resetInternalState()
    if (shouldGuardClick) {
      scheduleIgnoreClickReset()
    }

    if (wasDragging && canceledIndex >= 0 && fallbackItem !== undefined) {
      handlers.cancel({
        reason,
        index: canceledIndex,
        item: fallbackItem,
        key: fallbackKey
      })
      handlers.dragEnd({
        oldIndex: canceledIndex,
        newIndex: canceledIndex,
        changed: false,
        canceled: true,
        item: fallbackItem,
        key: fallbackKey
      })
    }
  }

  function commitReorder(oldIndex: number, newIndex: number, entry: SortableEntry) {
    const currentList = Array.isArray(props.modelValue) ? props.modelValue : []
    if (oldIndex < 0 || oldIndex >= currentList.length) return false
    const clampedNew = Math.min(currentList.length - 1, Math.max(0, newIndex))
    if (clampedNew === oldIndex) return false

    const nextList = reorderSortableList(currentList, oldIndex, clampedNew)
    committingReorder = true
    try {
      handlers.updateModelValue(nextList)
      handlers.change({
        list: nextList,
        oldIndex,
        newIndex: clampedNew,
        item: entry.item,
        key: entry.rawKey
      })
    } finally {
      committingReorder = false
    }
    return true
  }

  function finishDrag() {
    if (phase === 'idle') return
    if (phase === 'pending') {
      resetInternalState()
      return
    }

    const oldIndex = activeIndex.value
    const newIndex = targetIndex.value
    const shouldGuardClick = !props.handle || pointerKind === 'mouse'
    const currentList = Array.isArray(props.modelValue) ? props.modelValue : []
    const entry = getActiveEntry()

    resetInternalState()
    if (shouldGuardClick) {
      scheduleIgnoreClickReset()
    }

    if (!entry || oldIndex < 0 || oldIndex >= currentList.length) return

    const clampedNew = Math.min(currentList.length - 1, Math.max(0, newIndex))
    const changed = commitReorder(oldIndex, clampedNew, entry)

    handlers.dragEnd({
      oldIndex,
      newIndex: clampedNew,
      changed,
      canceled: false,
      item: entry.item,
      key: entry.rawKey
    })
  }

  function startPointer(index: number, event: SortableGestureEvent, kind: 'touch' | 'mouse') {
    if (props.disabled) return
    if (index < 0 || index >= entries.value.length) return

    if (kind === 'mouse') {
      if (phase !== 'idle' && pointerKind === 'touch') return
      if (Date.now() - lastTouchTime < SORTABLE_TOUCH_MOUSE_GUARD_MS) return
      if (!isSortablePrimaryMouseButton(event)) return
    } else {
      lastTouchTime = Date.now()
      if (countSortableTouches(event) > 1) {
        cancelDrag('multitouch')
        return
      }
    }

    const point = readSortablePoint(event)
    if (!point) return

    if (phase === 'dragging') {
      cancelDrag('manual')
    } else if (phase !== 'idle') {
      resetInternalState()
    }

    clearIgnoreClick()
    phase = 'pending'
    pointerKind = kind
    pendingIndex = index
    startX = point.clientX
    startY = point.clientY
    dragSnapshot = createSortableSnapshot(entries.value)

    if (props.longpress) {
      clearLongpressTimer()
      longpressTimer = setTimeout(() => {
        longpressTimer = undefined
        if (phase === 'pending' && pendingIndex === index && !props.disabled) {
          enterDragging(index, 0)
        }
      }, longpressDelay.value)
    }

    if (kind === 'mouse') {
      attachMouseListeners()
    }
  }

  function movePointer(event: SortableGestureEvent, kind: 'touch' | 'mouse') {
    if (props.disabled || phase === 'idle' || pointerKind !== kind) return

    if (kind === 'touch') {
      lastTouchTime = Date.now()
      if (countSortableTouches(event) > 1) {
        cancelDrag('multitouch')
        return
      }
    }

    const point = readSortablePoint(event)
    if (!point) return

    const deltaX = point.clientX - startX
    const deltaY = point.clientY - startY

    if (phase === 'pending') {
      if (props.longpress) {
        if (hasExceededSlop(deltaX, deltaY, SORTABLE_LONGPRESS_SLOP)) {
          resetInternalState()
        }
        return
      }

      if (!props.handle && isHorizontalSwipe(deltaX, deltaY, SORTABLE_DRAG_SLOP)) {
        resetInternalState()
        return
      }

      const slop = props.handle ? 2 : SORTABLE_DRAG_SLOP
      if (props.handle) {
        stopSortableEvent(event)
      }
      if (Math.abs(deltaY) < slop) return

      stopSortableEvent(event)
      enterDragging(pendingIndex, deltaY)
      return
    }

    // phase === 'dragging'
    stopSortableEvent(event)
    const entry = getActiveEntry()
    if (!entry) {
      cancelDrag('external-update')
      return
    }

    const nextY = clampSortableDragY(activeIndex.value, deltaY, entries.value.length, itemHeight.value, gap.value)
    const nextTarget = resolveSortableTargetIndex(nextY, entries.value.length, itemHeight.value, gap.value)
    dragY.value = nextY
    targetIndex.value = nextTarget

    handlers.dragMove({
      oldIndex: activeIndex.value,
      newIndex: nextTarget,
      offsetY: nextY,
      item: entry.item,
      key: entry.rawKey
    })
  }

  function endPointer(kind: 'touch' | 'mouse') {
    if (kind === 'touch') {
      lastTouchTime = Date.now()
    }
    if (phase === 'idle' || pointerKind !== kind) return
    finishDrag()
  }

  function cancelPointer(kind: 'touch' | 'mouse', reason: SortableCancelReason) {
    if (kind === 'touch') {
      lastTouchTime = Date.now()
    }
    if (phase === 'idle' || pointerKind !== kind) return
    cancelDrag(reason)
  }

  function attachMouseListeners() {
    detachMouseListeners()
    // #ifdef H5
    if (typeof window === 'undefined') return
    const onMouseMove = (event: MouseEvent) => {
      movePointer(event, 'mouse')
    }
    const onMouseUp = () => {
      endPointer('mouse')
    }
    const onBlur = () => {
      cancelPointer('mouse', 'manual')
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        cancelPointer('mouse', 'escape')
      }
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('keydown', onKeyDown)
    removeMouseListeners = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('keydown', onKeyDown)
    }
    // #endif
  }

  function checkMultitouchDuringHandleDrag(event: SortableGestureEvent): boolean {
    if (phase !== 'idle' && pointerKind === 'touch' && countSortableTouches(event) > 1) {
      cancelDrag('multitouch')
      return true
    }
    return false
  }

  function handleItemTouchStart(index: number, event: SortableGestureEvent) {
    if (checkMultitouchDuringHandleDrag(event)) return
    if (props.handle) {
      if (phase === 'idle') clearIgnoreClick()
      return
    }
    startPointer(index, event, 'touch')
  }

  function handleItemTouchMove(event: SortableGestureEvent) {
    if (checkMultitouchDuringHandleDrag(event)) return
    if (props.handle) return
    movePointer(event, 'touch')
  }

  function handleItemTouchEnd() {
    if (props.handle) return
    endPointer('touch')
  }

  function handleItemTouchCancel() {
    if (props.handle) return
    cancelPointer('touch', 'touchcancel')
  }

  function handleItemMouseDown(index: number, event: SortableGestureEvent) {
    if (props.handle) {
      if (phase === 'idle') clearIgnoreClick()
      return
    }
    startPointer(index, event, 'mouse')
  }

  function handleHandleTouchStart(index: number, event: SortableGestureEvent) {
    if (!props.handle) return
    startPointer(index, event, 'touch')
  }

  function handleHandleTouchMove(event: SortableGestureEvent) {
    if (!props.handle) return
    movePointer(event, 'touch')
  }

  function handleHandleTouchEnd() {
    if (!props.handle) return
    endPointer('touch')
  }

  function handleHandleTouchCancel() {
    if (!props.handle) return
    cancelPointer('touch', 'touchcancel')
  }

  function handleHandleMouseDown(index: number, event: SortableGestureEvent) {
    if (!props.handle) return
    startPointer(index, event, 'mouse')
  }

  function handleHandleClick() {
    // 消费手柄自身拖动结束后可能触发的合成 click，避免遗留状态误吞后续内容区点击
    clearIgnoreClick()
  }

  function handleItemClick(entry: SortableEntry) {
    if (ignoreClick) {
      clearIgnoreClick()
      return
    }
    handlers.itemClick({
      item: entry.item,
      index: entry.index,
      key: entry.rawKey
    })
  }

  function isEditableKeyboardTarget(target: unknown): boolean {
    if (!target || typeof target !== 'object') return false
    const el = target as { tagName?: unknown; isContentEditable?: unknown; closest?: (selector: string) => unknown }
    if (el.isContentEditable === true) return true
    const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : ''
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
    if (typeof el.closest === 'function') {
      return Boolean(el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'))
    }
    return false
  }

  function handleKeyboardReorder(index: number, event: { key?: string; target?: unknown; preventDefault?: () => void }) {
    if (props.disabled || phase !== 'idle') return
    if (index < 0 || index >= entries.value.length) return
    if (isEditableKeyboardTarget(event?.target)) return
    const key = event?.key
    if (key !== 'ArrowUp' && key !== 'ArrowDown') return

    const nextIndex = key === 'ArrowUp' ? index - 1 : index + 1
    if (nextIndex < 0 || nextIndex >= entries.value.length) return

    if (typeof event.preventDefault === 'function') event.preventDefault()
    const entry = entries.value[index]
    commitReorder(index, nextIndex, entry)
  }

  function handleItemKeyDown(index: number, event: { key?: string; target?: unknown; preventDefault?: () => void }) {
    if (props.handle) return
    handleKeyboardReorder(index, event)
  }

  function handleHandleKeyDown(index: number, event: { key?: string; target?: unknown; preventDefault?: () => void }) {
    if (!props.handle) return
    handleKeyboardReorder(index, event)
  }

  function getVisualIndex(index: number): number {
    return resolveSortableVisualIndex(index, activeIndex.value, targetIndex.value)
  }

  function getItemY(index: number): number {
    return resolveSortableItemY(index, activeIndex.value, targetIndex.value, dragY.value, itemHeight.value, gap.value)
  }

  // 外部列表变更（增删改、重排、替换项对象引用）在拖拽进行中时立即中断并恢复原位
  watch(
    entries,
    (nextEntries) => {
      if (committingReorder || phase === 'idle') return
      if (isSortableSnapshotChanged(dragSnapshot, nextEntries)) {
        cancelDrag('external-update')
      }
    },
    { flush: 'sync' }
  )

  // 运行时禁用立即中断正在进行的拖拽
  watch(
    () => props.disabled,
    (disabled) => {
      if (disabled && phase !== 'idle') {
        cancelDrag('disabled')
      }
    },
    { flush: 'sync' }
  )

  // 切换 handle / longpress 模式时中断旧手势，避免定时器或状态悬空
  watch(
    () => [props.handle, props.longpress] as const,
    () => {
      if (phase !== 'idle') {
        cancelDrag('manual')
      }
    }
  )

  onBeforeUnmount(() => {
    clearIgnoreClick()
    if (phase !== 'idle') {
      cancelDrag('unmount')
    } else {
      resetInternalState()
    }
  })

  return {
    entries,
    itemHeight,
    gap,
    step,
    animationDuration,
    containerHeight,
    activeIndex,
    targetIndex,
    dragY,
    isDragging,
    getVisualIndex,
    getItemY,
    cancel: () => cancelDrag('manual'),
    handleItemTouchStart,
    handleItemTouchMove,
    handleItemTouchEnd,
    handleItemTouchCancel,
    handleItemMouseDown,
    handleHandleTouchStart,
    handleHandleTouchMove,
    handleHandleTouchEnd,
    handleHandleTouchCancel,
    handleHandleMouseDown,
    handleHandleClick,
    handleItemClick,
    handleItemKeyDown,
    handleHandleKeyDown
  }
}
