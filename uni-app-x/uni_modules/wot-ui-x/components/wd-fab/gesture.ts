/** 手势只依赖平台触摸事件的公开坐标，不把 DOM 能力带入 App。 */
export interface FabTouchPoint {
  clientX: number
  clientY: number
}

export interface FabTouchEvent {
  touches?: ArrayLike<FabTouchPoint> | null
  changedTouches?: ArrayLike<FabTouchPoint> | null
  preventDefault?: () => void
  stopPropagation?: () => void
}

/** 读取主触摸点；touchend/touchcancel 允许回退到 changedTouches。 */
export function readFabTouch(event: FabTouchEvent, useChanged = false): FabTouchPoint | null {
  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  const point = preferred?.[0] ?? fallback?.[0] ?? null
  if (!point) return null
  if (!Number.isFinite(point.clientX) || !Number.isFinite(point.clientY)) return null
  return point
}

/**
 * 拖动中才阻止默认行为与冒泡；支付宝等不提供这两个方法的平台按能力调用。
 * 普通点击不阻止，避免吞掉 trigger 的 click。
 */
export function stopFabTouch(event: FabTouchEvent) {
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}
