/** 手势只依赖平台触摸事件的公开坐标，不把 DOM 能力带入 App。 */
export interface SwipeTouchPoint {
  clientX: number
  clientY: number
}

export interface SwipeTouchEvent {
  touches?: ArrayLike<SwipeTouchPoint> | null
  changedTouches?: ArrayLike<SwipeTouchPoint> | null
  preventDefault?: () => void
  stopPropagation?: () => void
}

export type SwipeAxis = '' | 'horizontal' | 'vertical'

/** 读取主触摸点；touchend/touchcancel 允许回退到 changedTouches。 */
export function readSwipeTouch(event: SwipeTouchEvent, useChanged = false): SwipeTouchPoint | null {
  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  return preferred?.[0] ?? fallback?.[0] ?? null
}

/** 第一次出现明确位移时锁定方向，避免横滑中途抖动交给纵向滚动。 */
export function resolveSwipeAxis(deltaX: number, deltaY: number, current: SwipeAxis): SwipeAxis {
  if (current !== '') return current
  if (deltaX === 0 && deltaY === 0) return ''
  return Math.abs(deltaX) >= Math.abs(deltaY) ? 'horizontal' : 'vertical'
}

/**
 * 仅在确认横向拖动时阻止默认行为。
 * 支付宝小程序触摸事件不提供这两个方法，因此按能力调用，不能依赖修饰符。
 */
export function stopHorizontalTouch(event: SwipeTouchEvent) {
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}
