/**
 * 只依赖触摸/点击事件的公开坐标字段，不把 DOM 专有事件带入 App。
 * 组件通过本模块读取触点、判断轴向坐标并按能力阻止默认行为，避免依赖模板修饰符。
 */

export interface SliderTouchPoint {
  clientX: number
  clientY: number
}

export interface SliderTouchEvent {
  touches?: ArrayLike<SliderTouchPoint> | null
  changedTouches?: ArrayLike<SliderTouchPoint> | null
  detail?: { x?: number; y?: number } | null
  clientX?: number
  clientY?: number
  button?: number
  buttons?: number
  preventDefault?: () => void
  stopPropagation?: () => void
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readPoint(value: SliderTouchPoint | undefined): SliderTouchPoint | null {
  if (!value || !isFiniteNumber(value.clientX) || !isFiniteNumber(value.clientY)) return null
  return { clientX: value.clientX, clientY: value.clientY }
}

/** 读取主触摸点；touchend/touchcancel 允许回退到 changedTouches。 */
export function readSliderTouchPoint(event: SliderTouchEvent | null | undefined, useChanged = false): SliderTouchPoint | null {
  if (!event) return null
  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  return readPoint(preferred?.[0]) ?? readPoint(fallback?.[0])
}

/**
 * 读取点击/触摸位置，优先级与旧版一致：detail 坐标 → 事件 client 坐标 → 触摸点。
 * 任一来源非有限时继续尝试下一个，不返回 NaN。
 */
export function readSliderPointerPosition(event: SliderTouchEvent | null | undefined, vertical: boolean): number | null {
  if (!event) return null

  const detail = event.detail
  if (detail) {
    const value = vertical ? detail.y : detail.x
    if (isFiniteNumber(value)) return value
  }

  const client = vertical ? event.clientY : event.clientX
  if (isFiniteNumber(client)) return client

  const point = readSliderTouchPoint(event)
  if (!point) return null
  return vertical ? point.clientY : point.clientX
}

/** 读取鼠标事件公开的 client 坐标；非有限或缺失时返回 null。 */
export function readSliderMousePoint(event: SliderTouchEvent | null | undefined): SliderTouchPoint | null {
  if (!event || !isFiniteNumber(event.clientX) || !isFiniteNumber(event.clientY)) return null
  return { clientX: event.clientX, clientY: event.clientY }
}

/** 仅允许鼠标主键（左键）或未携带 button 的兼容事件启动拖动。 */
export function isSliderPrimaryMouseButton(event: SliderTouchEvent | null | undefined): boolean {
  if (!event) return false
  return event.button === undefined || event.button === 0
}

/** 拖动中锁住页面滚动；支付宝等平台没有这两个方法，按能力调用。 */
export function stopSliderTouch(event: SliderTouchEvent | null | undefined) {
  if (!event) return
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}

/** 阻止点击冒泡，保留旧版轨道 @click.stop 的父级行为。 */
export function stopSliderPropagation(event: SliderTouchEvent | null | undefined) {
  if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
}
