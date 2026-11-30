/**
 * 只读取公开的触摸/滚动字段，不把 DOM 专有对象或私有实例字段带入 App。
 * 组件只依赖触点 `clientX/clientY` 与 scroll-view `scrollTop`，横向判断也只用这两项。
 */

export interface FloatingPanelTouchPoint {
  clientX: number
  clientY: number
}

export interface FloatingPanelTouchEvent {
  touches?: ArrayLike<FloatingPanelTouchPoint> | null
  changedTouches?: ArrayLike<FloatingPanelTouchPoint> | null
  preventDefault?: () => void
  stopPropagation?: () => void
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readPoint(value: FloatingPanelTouchPoint | undefined): FloatingPanelTouchPoint | null {
  if (!value || !isFiniteNumber(value.clientX) || !isFiniteNumber(value.clientY)) return null
  return { clientX: value.clientX, clientY: value.clientY }
}

/** 读取唯一主触点；`touchend/touchcancel` 可回退到 changedTouches。 */
export function readFloatingPanelTouchPoint(event: FloatingPanelTouchEvent | null | undefined, useChanged = false): FloatingPanelTouchPoint | null {
  if (!event) return null
  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  return readPoint(preferred?.[0]) ?? readPoint(fallback?.[0])
}

/** 触点数；没有触点列表时返回 0，供多点手势中断使用。 */
export function countFloatingPanelTouches(event: FloatingPanelTouchEvent | null | undefined): number {
  if (!event) return 0
  const touches = event.touches
  return touches && typeof touches.length === 'number' ? touches.length : 0
}

/**
 * 读取 scroll-view 滚动位置：优先公开事件 detail.scrollTop，其次 target 上的 scrollTop。
 * 兼容字符串数字；非法值返回 null，由调用方保留旧值。
 */
export function readFloatingPanelScrollTop(event: unknown): number | null {
  if (!event || typeof event !== 'object') return null
  const source = event as {
    detail?: { scrollTop?: unknown } | null
    target?: { scrollTop?: unknown } | null
  }
  const detailValue = source.detail?.scrollTop
  if (typeof detailValue === 'number' && Number.isFinite(detailValue)) return Math.max(0, detailValue)
  if (typeof detailValue === 'string' && detailValue.trim() !== '') {
    const parsed = Number(detailValue)
    if (Number.isFinite(parsed)) return Math.max(0, parsed)
  }
  const targetValue = source.target?.scrollTop
  if (typeof targetValue === 'number' && Number.isFinite(targetValue)) return Math.max(0, targetValue)
  return null
}

/** 面板拖拽需要阻止内容/页面继续滚动；平台缺少方法时按能力调用。 */
export function stopFloatingPanelTouch(event: FloatingPanelTouchEvent | null | undefined) {
  if (!event) return
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}
