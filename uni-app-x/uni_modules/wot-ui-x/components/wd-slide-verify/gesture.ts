/**
 * 只依赖触摸事件的公开坐标/identifier 字段，不把 DOM 专有事件带入 App。
 * 组件统一用 identifier 跟踪发起拖动的那根手指：
 * - 多指加入时继续跟原手指，第二根手指不会重新开始拖动；
 * - 原手指仍按住时，其它手指的 touchend 不会提前结束本次拖动；
 * - identifier 缺失时退回第一个触点，与旧版读取 touches[0] 的行为一致。
 */

export interface SlideVerifyTouchPoint {
  clientX: number
  clientY: number
  identifier: number | null
}

export interface SlideVerifyTouchLike {
  clientX?: number
  clientY?: number
  identifier?: number
}

export interface SlideVerifyTouchEvent {
  touches?: ArrayLike<SlideVerifyTouchLike> | null
  changedTouches?: ArrayLike<SlideVerifyTouchLike> | null
  preventDefault?: () => void
  stopPropagation?: () => void
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** identifier 缺失或非法时返回 null，表示“未指定”，按第一个触点匹配。 */
export function readSlideVerifyTouchIdentifier(value: unknown): number | null {
  const identifier = (value as SlideVerifyTouchLike | null | undefined)?.identifier
  return isFiniteNumber(identifier) ? identifier : null
}

function toSlideVerifyTouchPoint(value: SlideVerifyTouchLike | null | undefined): SlideVerifyTouchPoint | null {
  if (!value || !isFiniteNumber(value.clientX) || !isFiniteNumber(value.clientY)) return null
  return {
    clientX: value.clientX,
    clientY: value.clientY,
    identifier: readSlideVerifyTouchIdentifier(value)
  }
}

/**
 * 在触点列表中查找目标手指：
 * - 已记录 identifier：只返回同一 identifier，找不到表示该手指已抬起；
 * - 未记录 identifier：返回第一个带有限坐标的触点。
 */
export function findSlideVerifyTouch(
  list: ArrayLike<SlideVerifyTouchLike> | null | undefined,
  identifier: number | null
): SlideVerifyTouchPoint | null {
  if (!list) return null
  for (let index = 0; index < list.length; index++) {
    const point = toSlideVerifyTouchPoint(list[index])
    if (!point) continue
    if (identifier === null || point.identifier === identifier) return point
  }
  return null
}

/** 起手优先读取新加入的触点，移动时优先读取当前触点列表。 */
export function readSlideVerifyTouchPoint(
  event: SlideVerifyTouchEvent | null | undefined,
  identifier: number | null = null,
  useChanged = false
): SlideVerifyTouchPoint | null {
  if (!event) return null
  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  return findSlideVerifyTouch(preferred, identifier) ?? findSlideVerifyTouch(fallback, identifier)
}

/**
 * 本次 touchend/touchcancel 是否代表发起手指已抬起。
 * 优先看 changedTouches（各端都会列出本次变化的手指）：
 * - 包含发起手指 → 已抬起；
 * - 只包含其它手指 → 继续跟踪；
 * - 无法识别变化的手指时，若发起手指仍在 touches 中则继续，否则按单指结束处理。
 */
export function isSlideVerifyTouchReleased(event: SlideVerifyTouchEvent | null | undefined, identifier: number | null): boolean {
  if (!event || identifier === null) return true
  const changed = event.changedTouches
  let hasIdentifier = false
  if (changed) {
    for (let i = 0; i < changed.length; i++) {
      const id = readSlideVerifyTouchIdentifier(changed[i])
      if (id === identifier) return true
      if (id !== null) hasIdentifier = true
    }
  }
  if (hasIdentifier) return false
  const touches = event.touches
  if (touches) {
    for (let i = 0; i < touches.length; i++) {
      if (readSlideVerifyTouchIdentifier(touches[i]) === identifier) return false
    }
  }
  return true
}

/** 拖动期间按能力阻止默认行为，避免页面纵向滚动抢走滑动；App 上没有这两个方法时跳过。 */
export function stopSlideVerifyTouch(event: SlideVerifyTouchEvent | null | undefined): void {
  if (!event) return
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}
