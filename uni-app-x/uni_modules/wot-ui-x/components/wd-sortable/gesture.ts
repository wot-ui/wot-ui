export interface SortablePoint {
  clientX: number
  clientY: number
}

export interface SortableGestureEvent {
  touches?: ArrayLike<SortablePoint> | null
  changedTouches?: ArrayLike<SortablePoint> | null
  clientX?: number
  clientY?: number
  button?: number
  preventDefault?: () => void
  stopPropagation?: () => void
}

/** 非长按模式进入拖拽的最小位移阈值（px），用于区分点击与拖动 */
export const SORTABLE_DRAG_SLOP = 6

/** 长按等待期内允许的手指微抖阈值（px），超出即取消长按并交还滚动 */
export const SORTABLE_LONGPRESS_SLOP = 8

/** 触摸结束后忽略浏览器合成 mouse 事件的时间窗口（ms） */
export const SORTABLE_TOUCH_MOUSE_GUARD_MS = 500

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readPointObject(point: SortablePoint | undefined): SortablePoint | null {
  if (!point || !isFiniteNumber(point.clientX) || !isFiniteNumber(point.clientY)) return null
  return { clientX: point.clientX, clientY: point.clientY }
}

/**
 * 读取触摸或鼠标事件的主坐标点（只读取公开字段，不依赖平台私有对象）
 */
export function readSortablePoint(event: SortableGestureEvent | null | undefined, useChanged = false): SortablePoint | null {
  if (!event) return null
  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  const fromTouch = readPointObject(preferred?.[0]) ?? readPointObject(fallback?.[0])
  if (fromTouch) return fromTouch
  if (isFiniteNumber(event.clientX) && isFiniteNumber(event.clientY)) {
    return { clientX: event.clientX, clientY: event.clientY }
  }
  return null
}

/**
 * 读取当前触摸点数量（无 touches 列表时返回 0）
 */
export function countSortableTouches(event: SortableGestureEvent | null | undefined): number {
  if (!event || !event.touches) return 0
  return typeof event.touches.length === 'number' ? event.touches.length : 0
}

/**
 * 仅允许鼠标主键（左键）启动拖拽
 */
export function isSortablePrimaryMouseButton(event: SortableGestureEvent | null | undefined): boolean {
  if (!event) return false
  return event.button === undefined || event.button === 0
}

/**
 * 安全阻止事件冒泡与默认滚动行为
 */
export function stopSortableEvent(event: SortableGestureEvent | null | undefined): void {
  if (!event) return
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}

/**
 * 判断位移是否超出防误触阈值
 */
export function hasExceededSlop(deltaX: number, deltaY: number, slop: number): boolean {
  return Math.abs(deltaX) >= slop || Math.abs(deltaY) >= slop
}

/**
 * 判断手势是否明显偏向横向滑动（避免与横向滑动操作冲突）
 */
export function isHorizontalSwipe(deltaX: number, deltaY: number, slop: number): boolean {
  const absX = Math.abs(deltaX)
  const absY = Math.abs(deltaY)
  return absX >= slop && absX > absY
}

/**
 * 尝试触发轻微震动反馈（不支持的平台静默跳过）
 */
export function triggerSortableVibrate(): void {
  try {
    if (typeof uni !== 'undefined' && typeof uni.vibrateShort === 'function') {
      uni.vibrateShort({})
    }
  } catch {
    // 忽略平台不支持或权限受限场景
  }
}
