import type { SignatureTouchRotation } from './types'

/**
 * wd-signature 的触点坐标换算。
 *
 * 旧版直接读取 `event.touches[0].x/y`（小程序 canvas 的局部坐标）。uni-app x 的
 * `UniTouch` 只有 clientX/clientY/pageX/pageY/screenX/screenY，没有局部 x/y，因此
 * 必须用实测画布矩形把屏幕坐标换算成画布坐标；画布被 CSS 旋转时再按旋转反变换。
 * 这里不依赖鼠标事件、DOM 全局或 Vue 实例，纯函数便于三端共用与单测。
 */

/** 实测画布矩形（与 `createSelectorQuery().boundingClientRect()` 对齐）。 */
export interface SignatureRect {
  left: number
  top: number
  width: number
  height: number
}

/** 画布本地坐标。 */
export interface SignatureLocalPoint {
  x: number
  y: number
}

/** 触摸点最小结构；App/Web/微信的事件对象都满足。 */
export interface SignatureTouchLike {
  x?: number
  y?: number
  clientX?: number
  clientY?: number
  pageX?: number
  pageY?: number
  identifier?: number
}

/** 触摸事件最小结构。 */
export interface SignatureTouchEventLike {
  /** Web 使用 TouchList，App/小程序使用数组；两者均按索引读取。 */
  touches?: ArrayLike<SignatureTouchLike>
  changedTouches?: ArrayLike<SignatureTouchLike>
}

export interface MapTouchOptions {
  clientX: number
  clientY: number
  rect: SignatureRect | null
  /** 画布逻辑宽度（CSS px，与绘制坐标一致）。 */
  width: number
  /** 画布逻辑高度（CSS px）。 */
  height: number
  rotation?: SignatureTouchRotation | null
}

const FULL_CIRCLE = 360

function toFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** 角度归一化到 (-180, 180]，供反变换使用；非法值按 0。 */
export function normalizeRotationAngle(angle: unknown): number {
  const value = toFiniteNumber(angle)
  if (value === null) return 0
  let normalized = value % FULL_CIRCLE
  if (normalized > 180) normalized -= FULL_CIRCLE
  if (normalized <= -180) normalized += FULL_CIRCLE
  // 避免返回 -0：横屏参数可能出现 -360，调用方按 0 处理更直观。
  return normalized === 0 ? 0 : normalized
}

/** 从触摸事件读取第一个触点的 client 坐标；缺失或非法返回 null。 */
export function readTouchClient(event: unknown): { clientX: number; clientY: number } | null {
  const source = event as SignatureTouchEventLike | null
  const list = source?.touches && source.touches.length > 0 ? source.touches : source?.changedTouches
  const touch = list?.[0]
  const clientX = toFiniteNumber(touch?.clientX) ?? toFiniteNumber(touch?.x)
  const clientY = toFiniteNumber(touch?.clientY) ?? toFiniteNumber(touch?.y)
  if (clientX === null || clientY === null) return null
  return { clientX, clientY }
}

/** 实测矩形的宽高是否可用（部分平台返回 0）。 */
export function isValidRect(rect: SignatureRect | null | undefined): rect is SignatureRect {
  return Boolean(
    rect &&
      Number.isFinite(rect.left) &&
      Number.isFinite(rect.top) &&
      Number.isFinite(rect.width) &&
      Number.isFinite(rect.height) &&
      rect.width > 0 &&
      rect.height > 0
  )
}

/**
 * 屏幕坐标 → 画布本地坐标。
 *
 * - 未旋转（angle === 0）：以实测矩形左上角为原点，并按“逻辑尺寸 / 实测尺寸”校正
 *   CSS 缩放，避免 canvas 的 CSS 尺寸与绘制尺寸不一致时落笔偏移。
 * - 已旋转：以旋转中心 `pivot`（屏幕坐标）与画布本地 `origin` 做反变换。
 *   未显式给 pivot 时回退到实测矩形中心；未给 origin 时回退到画布中心。
 */
export function mapClientToCanvas(options: MapTouchOptions): SignatureLocalPoint | null {
  const { clientX, clientY, rect } = options
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null

  const width = toFiniteNumber(options.width) ?? 0
  const height = toFiniteNumber(options.height) ?? 0
  if (width <= 0 || height <= 0) return null

  const rotation = options.rotation
  const angle = normalizeRotationAngle(rotation?.angle)

  if (angle !== 0) {
    const rectCenterX = isValidRect(rect) ? rect.left + rect.width / 2 : null
    const rectCenterY = isValidRect(rect) ? rect.top + rect.height / 2 : null
    const pivotX = toFiniteNumber(rotation?.pivotX) ?? rectCenterX
    const pivotY = toFiniteNumber(rotation?.pivotY) ?? rectCenterY
    if (pivotX === null || pivotY === null) return null

    const originX = toFiniteNumber(rotation?.originX) ?? width / 2
    const originY = toFiniteNumber(rotation?.originY) ?? height / 2

    // 屏幕 → 画布是旋转的逆变换：local = origin + R(-angle) * (client - pivot)。
    const radians = (-angle * Math.PI) / 180
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)
    const dx = clientX - pivotX
    const dy = clientY - pivotY
    const x = originX + (dx * cos - dy * sin)
    const y = originY + (dx * sin + dy * cos)
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
  }

  if (!isValidRect(rect)) return null
  const scaleX = width / rect.width
  const scaleY = height / rect.height
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  }
}

/** 微信新版 Canvas 提供相对画布的 x/y，父容器滚动后仍保持正确。 */
export function readCanvasLocalTouch(event: unknown): SignatureLocalPoint | null {
  const source = event as SignatureTouchEventLike | null
  const touch = source?.touches?.[0] ?? source?.changedTouches?.[0]
  const x = toFiniteNumber(touch?.x)
  const y = toFiniteNumber(touch?.y)
  return x === null || y === null ? null : { x, y }
}
