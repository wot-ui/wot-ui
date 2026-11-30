/**
 * 侧栏手势只读取公开触点坐标，不把 DOM 专有事件带入 App。
 *
 * 坐标约定：优先 clientY，缺失时回退 pageY；两者都用于和
 * boundingClientRect 的视口 top 换算。当前 Demo 页面根不滚动，pageY 与
 * clientY 相同；若调用方自行滚动页面，应尽量提供 clientY。
 */
export interface IndexBarTouchPoint {
  clientY?: number
  pageY?: number
}

export interface IndexBarTouchEvent {
  touches?: ArrayLike<IndexBarTouchPoint> | null
  changedTouches?: ArrayLike<IndexBarTouchPoint> | null
  clientY?: number
  pageY?: number
  detail?: unknown
  preventDefault?: () => void
  stopPropagation?: () => void
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readPoint(point: IndexBarTouchPoint | undefined): number | null {
  if (!point) return null
  if (isFiniteNumber(point.clientY)) return point.clientY
  if (isFiniteNumber(point.pageY)) return point.pageY
  return null
}

function readFirst(list: ArrayLike<IndexBarTouchPoint> | null | undefined): number | null {
  if (!list || list.length === 0) return null
  return readPoint(list[0])
}

/**
 * 读取手势纵坐标。move 优先 touches；end/cancel 优先 changedTouches，
 * 任一侧缺失时回退另一侧。touchend 的 touches 通常为空，不能因此崩溃。
 */
export function readIndexBarTouchY(event: IndexBarTouchEvent | null | undefined, useChanged = false): number | null {
  if (!event) return null
  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  const point = readFirst(preferred) ?? readFirst(fallback)
  if (point !== null) return point
  if (isFiniteNumber(event.clientY)) return event.clientY
  if (isFiniteNumber(event.pageY)) return event.pageY
  const detail = event.detail
  if (detail && typeof detail === 'object' && isFiniteNumber((detail as { y?: unknown }).y)) return (detail as { y: number }).y
  return null
}

/** 拖动中锁住页面滚动；平台没有这两个方法时按能力调用。 */
export function stopIndexBarTouch(event: IndexBarTouchEvent | null | undefined) {
  if (!event) return
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}

/** 侧栏 item 的点击与触摸合成事件去重，避免一次触摸触发两次定位。 */
export function shouldAcceptIndexBarClick(now: number, suppressUntil: number): boolean {
  return !(Number.isFinite(suppressUntil) && now < suppressUntil)
}
