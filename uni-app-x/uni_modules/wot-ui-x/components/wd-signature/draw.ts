import type { Line, Point } from './types'

/**
 * wd-signature 的局部绘制管道。
 *
 * 只保留旧版真实使用的 2D 指令：清屏、背景填充、直线段、二次贝塞尔笔锋、点击圆点。
 * 旧版基于旧版 CanvasContext（setFillStyle/draw）的中间层不再保留；坐标、速度、
 * 线宽与贝塞尔控制点公式按旧版逐行对齐，保证笔迹与撤销/恢复的重绘语义一致。
 *
 * 该模块不做任何平台判断，也不读取 DOM；测试用记录指令的上下文桩即可验证语义。
 */

/** 绘制所需的最小 2D 上下文接口；真实上下文与测试桩都满足。 */
export interface Signature2DContext {
  fillStyle: string
  strokeStyle: string
  lineWidth: number
  lineCap: string
  lineJoin: string
  globalCompositeOperation?: string
  beginPath: () => void
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => void
  arc: (x: number, y: number, radius: number, startAngle: number, endAngle: number, anticlockwise?: boolean) => void
  stroke: () => void
  fill: () => void
  clearRect: (x: number, y: number, width: number, height: number) => void
  fillRect: (x: number, y: number, width: number, height: number) => void
}

/** 笔锋参数快照；落笔时从 props 读取一次，避免中途改 props 影响已开始的笔迹。 */
export interface PressureOptions {
  pressure: boolean
  lineWidth: number
  minWidth: number
  maxWidth: number
  minSpeed: number
}

/** 画布绘制参数。 */
export interface SignaturePaintOptions {
  width: number
  height: number
  /** 原始 `backgroundColor`；空值/透明色时不铺底，保留 PNG 透明背景。 */
  backgroundColor?: string
  lines: readonly Line[]
  /** 正在绘制、尚未进入历史的一笔；重绘时一并补上。 */
  currentLine?: Line | null
  /** 导出 JPG 时把透明背景合成为白色（JPEG 没有 alpha 通道）。 */
  jpegBackground?: boolean
}

const HEX8 = /^#([0-9a-f]{8})$/i
const HEX4 = /^#([0-9a-f]{4})$/i
const JPEG_BACKGROUND = '#FFFFFF'

function toFinite(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function roundAlpha(value: number): string {
  const alpha = Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000
  return String(alpha)
}

/**
 * 把 8 位/4 位十六进制颜色规范成 canvas 能稳定解析的写法。
 * 主题令牌常用 `#RRGGBBAA`（例如 `#FFFFFFFF`），部分原生 canvas 不接受 8 位写法。
 */
export function normalizeColor(color: string | undefined, fallback = '#000000'): string {
  const value = typeof color === 'string' ? color.trim() : ''
  if (!value) return fallback

  const eight = value.match(HEX8)
  if (eight) {
    const hex = eight[1]
    const alpha = parseInt(hex.slice(6, 8), 16)
    if (alpha === 255) return `#${hex.slice(0, 6)}`
    const red = parseInt(hex.slice(0, 2), 16)
    const green = parseInt(hex.slice(2, 4), 16)
    const blue = parseInt(hex.slice(4, 6), 16)
    return `rgba(${red}, ${green}, ${blue}, ${roundAlpha(alpha / 255)})`
  }

  const four = value.match(HEX4)
  if (four) {
    const hex = four[1]
    const alpha = parseInt(hex.slice(3, 4).repeat(2), 16)
    const red = parseInt(hex.slice(0, 1).repeat(2), 16)
    const green = parseInt(hex.slice(1, 2).repeat(2), 16)
    const blue = parseInt(hex.slice(2, 3).repeat(2), 16)
    return alpha === 255 ? `#${hex.slice(0, 3)}` : `rgba(${red}, ${green}, ${blue}, ${roundAlpha(alpha / 255)})`
  }

  return value
}

/**
 * 判断颜色是否为透明色（旧版实现，补充 `none`）。
 * @param color 颜色值（支持 rgba/hsla/hex/transparent）
 */
export function isTransparentColor(color: string | undefined): boolean {
  if (!color) return true
  const value = color.trim()
  const transparentKeywords = ['transparent', 'none', '#0000', '#00000000']
  if (transparentKeywords.includes(value.toLowerCase())) return true

  const rgbaMatch = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*(\d*\.?\d+))?\s*\)$/i)
  if (rgbaMatch) {
    const alpha = rgbaMatch[4] ? parseFloat(rgbaMatch[4]) : 1
    return alpha === 0
  }

  const hslaMatch = value.match(/^hsla?\(\s*(\d+)(?:deg)?\s*,\s*(\d+)%\s*,\s*(\d+)%(?:\s*,\s*(\d*\.?\d+))?\)$/i)
  if (hslaMatch) {
    const alpha = hslaMatch[4] ? parseFloat(hslaMatch[4]) : 1
    return alpha === 0
  }

  const hexMatch = value.match(/^#([0-9a-f]{8}|[0-9a-f]{4})$/i)
  if (hexMatch) {
    const hex = hexMatch[1]
    const alphaHex = hex.length === 8 ? hex.slice(6, 8) : hex.slice(3, 4).repeat(2)
    return parseInt(alphaHex, 16) === 0
  }

  return false
}

/**
 * 计算笔画宽度（旧版速度模拟笔锋公式，非硬件压感）。
 * @param speed 当前绘制速度（px/ms）
 */
export function calculateLineWidth(speed: number, options: PressureOptions): number {
  if (!options.pressure) return toFinite(options.lineWidth, 3)
  const minSpeed = options.minSpeed || 1.5
  const maxWidth = toFinite(options.maxWidth, 6)
  const minWidth = toFinite(options.minWidth, 2)
  const currentSpeed = Number.isFinite(speed) ? speed : minSpeed
  const limitedSpeed = Math.min(minSpeed * 10, Math.max(minSpeed, currentSpeed))
  const addWidth = ((maxWidth - minWidth) * (limitedSpeed - minSpeed)) / minSpeed
  const lineWidth = Math.max(maxWidth - addWidth, minWidth)
  return Math.min(lineWidth, maxWidth)
}

/**
 * 默认笔画宽度：笔锋模式取最大/最小宽度的平均值，普通模式取 `lineWidth`。
 */
export function getDefaultLineWidth(options: PressureOptions): number {
  if (options.pressure) {
    return (toFinite(options.maxWidth, 6) + toFinite(options.minWidth, 2)) / 2
  }
  return toFinite(options.lineWidth, 3)
}

/** 两点间距离。 */
export function distanceBetween(from: Point, to: Point): number {
  const dx = to.x - from.x
  const dy = to.y - from.y
  return Math.sqrt(dx * dx + dy * dy)
}

/**
 * 按旧版公式计算当前点的移动速度；相同时间戳按 0.1ms 处理，避免除零。
 */
export function computeSpeed(from: Point, to: Point): number {
  const distance = distanceBetween(from, to)
  const elapsed = to.t - from.t || 0.1
  return distance / elapsed
}

/** 贝塞尔控制点计算结果。 */
export interface CurveControls {
  lastX1: number
  lastY1: number
  lastX2: number
  lastY2: number
}

/**
 * 旧版笔锋曲线控制点公式；只依赖前一点、当前点、当前点速度与最小速度阈值。
 */
export function resolveCurveControls(prePoint: Point, point: Point, minSpeed: number): CurveControls {
  const disX = point.x - prePoint.x
  const disY = point.y - prePoint.y
  const distance = Math.sqrt(disX * disX + disY * disY)

  if (distance <= 2) {
    const middleX = prePoint.x + disX * 0.5
    const middleY = prePoint.y + disY * 0.5
    return { lastX1: middleX, lastY1: middleY, lastX2: middleX, lastY2: middleY }
  }

  const speed = point.speed || 0
  const threshold = minSpeed || 1.5
  const speedFactor = Math.max(0.1, Math.min(0.9, speed / (threshold * 10)))
  return {
    lastX1: prePoint.x + disX * (0.2 + speedFactor * 0.3),
    lastY1: prePoint.y + disY * (0.2 + speedFactor * 0.3),
    lastX2: prePoint.x + disX * (0.8 - speedFactor * 0.3),
    lastY2: prePoint.y + disY * (0.8 - speedFactor * 0.3)
  }
}

function applyStrokeStyle(context: Signature2DContext, color: string, width: number): void {
  context.strokeStyle = normalizeColor(color)
  context.lineWidth = Math.max(0.1, toFinite(width, 1))
  context.lineCap = 'round'
  context.lineJoin = 'round'
}

/** 普通模式：直接用线段连接相邻两点。 */
export function drawStraightSegment(context: Signature2DContext, prePoint: Point, point: Point, color: string, width: number): void {
  applyStrokeStyle(context, color, width)
  context.beginPath()
  context.moveTo(prePoint.x, prePoint.y)
  context.lineTo(point.x, point.y)
  context.stroke()
}

/**
 * 笔锋模式：使用历史点里保存的控制点绘制两段二次贝塞尔。
 * 与旧版一致，前一段没有可用的 prePoint 控制点时不绘制（下一段开始成形）。
 */
export function drawPressureSegment(context: Signature2DContext, prePoint: Point, point: Point, line: Line): void {
  const { lastX1, lastY1, lastX2, lastY2 } = prePoint
  if (typeof lastX1 !== 'number' || typeof lastY1 !== 'number' || typeof lastX2 !== 'number' || typeof lastY2 !== 'number') return
  const { lastX1: pointX1, lastY1: pointY1 } = point
  if (typeof pointX1 !== 'number' || typeof pointY1 !== 'number') return

  const lineWidth = typeof point.lineWidth === 'number' ? point.lineWidth : line.width
  applyStrokeStyle(context, line.color, lineWidth)

  context.beginPath()
  context.moveTo(lastX2, lastY2)
  context.quadraticCurveTo(prePoint.x, prePoint.y, pointX1, pointY1)
  context.stroke()

  if (!prePoint.isFirstPoint) {
    context.beginPath()
    context.moveTo(lastX1, lastY1)
    context.quadraticCurveTo(prePoint.x, prePoint.y, lastX2, lastY2)
    context.stroke()
  }
}

/** 单击/单点留下的笔迹：旧版计入历史但不绘制，这里补一个圆点（记录为缺陷修正）。 */
export function drawDot(context: Signature2DContext, point: Point, line: Line): void {
  const radius = Math.max(toFinite(line.width, 3) / 2, 0.5)
  context.fillStyle = normalizeColor(line.color)
  context.beginPath()
  context.arc(point.x, point.y, radius, 0, Math.PI * 2, false)
  context.fill()
}

/** 重绘一整笔：普通模式逐点连线，笔锋模式复用历史保存的控制点。 */
export function drawLine(context: Signature2DContext, line: Line): void {
  const { points } = line
  if (!points.length) return
  if (points.length === 1) {
    drawDot(context, points[0], line)
    return
  }

  if (line.isPressure && points.length === 2) {
    drawStraightSegment(context, points[0], points[1], line.color, line.width)
    return
  }

  if (line.isPressure) {
    for (let index = 1; index < points.length; index++) {
      drawPressureSegment(context, points[index - 1], points[index], line)
    }
    return
  }

  for (let index = 1; index < points.length; index++) {
    drawStraightSegment(context, points[index - 1], points[index], line.color, line.width)
  }
}

/**
 * 重绘整块画布：清屏 → 背景 → 历史笔迹 → 当前笔迹。
 * 背景透明时不铺底，保证导出 PNG 保留 alpha。
 */
export function paintSignature(context: Signature2DContext, options: SignaturePaintOptions): void {
  const width = toFinite(options.width, 0)
  const height = toFinite(options.height, 0)
  if (width <= 0 || height <= 0) return

  context.globalCompositeOperation = 'source-over'
  context.clearRect(0, 0, width, height)

  if (!isTransparentColor(options.backgroundColor)) {
    context.fillStyle = normalizeColor(options.backgroundColor)
    context.fillRect(0, 0, width, height)
  } else if (options.jpegBackground) {
    // JPEG 无 alpha 通道；透明底必须显式合成白色，否则平台多按黑色处理。
    context.fillStyle = JPEG_BACKGROUND
    context.fillRect(0, 0, width, height)
  }

  for (const line of options.lines) drawLine(context, line)
  if (options.currentLine) drawLine(context, options.currentLine)
}
