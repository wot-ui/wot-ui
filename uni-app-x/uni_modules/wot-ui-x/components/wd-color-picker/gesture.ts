import { clamp } from './color'

export interface ColorPickerRect {
  left: number
  top: number
  width: number
  height: number
}

export interface ColorPickerPoint {
  x: number
  y: number
}

export interface ColorPickerTouchLike {
  clientX?: number
  clientY?: number
  pageX?: number
  pageY?: number
  x?: number
  y?: number
}

export interface ColorPickerPointerEvent {
  touches?: ArrayLike<ColorPickerTouchLike> | null
  changedTouches?: ArrayLike<ColorPickerTouchLike> | null
  detail?: number | { x?: number; y?: number; value?: string } | null
  clientX?: number
  clientY?: number
  pageX?: number
  pageY?: number
  x?: number
  y?: number
  preventDefault?: () => void
  stopPropagation?: () => void
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function extractCoords(source: ColorPickerTouchLike | null | undefined): ColorPickerPoint | null {
  if (!source) return null
  const x = isFiniteNumber(source.clientX) ? source.clientX : isFiniteNumber(source.pageX) ? source.pageX : isFiniteNumber(source.x) ? source.x : null
  const y = isFiniteNumber(source.clientY) ? source.clientY : isFiniteNumber(source.pageY) ? source.pageY : isFiniteNumber(source.y) ? source.y : null
  if (x === null || y === null) return null
  return { x, y }
}

/**
 * 读取触摸/鼠标/点击事件坐标（只读取公开字段，兼容 Web/MP/App Vapor）
 */
export function readPointerPoint(event: ColorPickerPointerEvent | null | undefined, useChanged = false): ColorPickerPoint | null {
  if (!event) return null

  const preferred = useChanged ? event.changedTouches : event.touches
  const fallback = useChanged ? event.touches : event.changedTouches
  const touchPoint = extractCoords(preferred?.[0]) ?? extractCoords(fallback?.[0])
  if (touchPoint) return touchPoint

  const direct = extractCoords(event)
  if (direct) return direct

  if (event.detail && typeof event.detail === 'object' && isFiniteNumber(event.detail.x) && isFiniteNumber(event.detail.y)) {
    return { x: event.detail.x, y: event.detail.y }
  }

  return null
}

/**
 * 校验节点矩形是否有效
 */
export function isValidRect(rect: ColorPickerRect | null | undefined): rect is ColorPickerRect {
  if (!rect) return false
  return [rect.left, rect.top, rect.width, rect.height].every((item) => Number.isFinite(item)) && rect.width > 0 && rect.height > 0
}

/**
 * 根据坐标与目标区域矩形计算归一化百分比（0-100）
 */
export function getPercentFromPoint(point: ColorPickerPoint | null, rect: ColorPickerRect | null, vertical = false): number | null {
  if (!point || !isValidRect(rect)) return null
  const start = vertical ? rect.top : rect.left
  const size = vertical ? rect.height : rect.width
  const current = vertical ? point.y : point.x
  return clamp(((current - start) / size) * 100, 0, 100)
}

/**
 * 拖动时阻止页面或弹层滚动穿透（按平台能力安全调用）
 */
export function lockPointerEvent(event: ColorPickerPointerEvent | null | undefined) {
  if (!event) return
  if (typeof event.stopPropagation === 'function') event.stopPropagation()
  if (typeof event.preventDefault === 'function') event.preventDefault()
}

/**
 * 读取输入框事件文本值
 */
export function getInputEventValue(event: unknown): string {
  if (typeof event === 'string') return event
  if (!event || typeof event !== 'object') return ''
  const record = event as { detail?: { value?: unknown }; target?: { value?: unknown }; value?: unknown }
  const raw = record.detail?.value ?? record.target?.value ?? record.value ?? ''
  return typeof raw === 'string' ? raw : String(raw)
}

let colorPickerIdSeed = 0

/** 生成组件内部测量用稳定唯一 ID */
export function createColorPickerId(): string {
  colorPickerIdSeed += 1
  return `wd-color-picker-${colorPickerIdSeed}`
}
