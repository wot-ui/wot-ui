import type { CircleColor, StrokeLinecapType } from './types'

/** 整圆角度，与旧实现一致。 */
export const CIRCLE_PERIMETER = Math.PI * 2
/** 进度从 12 点方向开始。 */
export const CIRCLE_BEGIN_ANGLE = -Math.PI / 2
export const CIRCLE_DEFAULT_COLOR = '#1C64FD'
export const CIRCLE_DEFAULT_LAYER_COLOR = '#F2F3F5'
export const CIRCLE_DEFAULT_STROKE_WIDTH = 18

/** 渐变对象的最小结构；真实上下文传入 CanvasGradient，测试传入可记录 stop 的桩。 */
export interface CircleGradientLike {
  addColorStop(stop: number, color: string): void
}

/** 只声明 wd-circle 实际使用的 2D 能力，避免把旧版 CanvasContext 方法带进 x。 */
export interface Circle2DContext {
  fillStyle: string | CircleGradientLike
  strokeStyle: string | CircleGradientLike
  lineWidth: number
  lineCap: StrokeLinecapType
  beginPath(): void
  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, anticlockwise: boolean): void
  stroke(): void
  fill(): void
  clearRect(x: number, y: number, width: number, height: number): void
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): CircleGradientLike
}

export interface CircleDrawOptions {
  /** 圆环直径（逻辑 px）。 */
  size: number
  /** 旧 `strokeWidth` 语义：未设置 fill 时实际描边宽度为其一半，见 drawCircle 注释。 */
  strokeWidth: number
  color: CircleColor
  layerColor: string
  fill: string
  strokeLinecap: StrokeLinecapType
  clockwise: boolean
  /** 当前绘制进度（0–100）。 */
  progress: number
}

export interface CircleGradientStop {
  offset: number
  color: string
}

/** 进度钳制到 0–100；非有限输入按 0 处理，避免把 NaN 传给 arc。 */
export function normalizeCircleProgress(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.min(Math.max(value, 0), 100)
}

/** 端点形状兜底到旧默认 round；未知值不静默改写成无效 canvas 值。 */
export function normalizeStrokeLinecap(value: string): StrokeLinecapType {
  return value === 'butt' || value === 'square' ? value : 'round'
}

/** 合法尺寸才绘制；0、负数与非有限值直接跳过，由组件记录未初始化状态。 */
export function normalizeCircleSize(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

/**
 * 归一化渐变停止点：
 * - 键按旧版约定视为 0–100 百分比，兼容 `'0'`、`'0%'`、`'50'`；
 * - 非数字键、空颜色与非有限偏移会被跳过（旧实现会把 NaN 传给 addColorStop 抛错）；
 * - 偏移超出 0–1 时钳制，避免 canvas 抛 IndexSizeError；
 * - 结果按数值升序，同偏移保持插入顺序。
 */
export function normalizeGradientStops(color: Record<string, string> | null | undefined): CircleGradientStop[] {
  const stops: CircleGradientStop[] = []
  if (!color || typeof color !== 'object') return stops
  for (const key of Object.keys(color)) {
    const percentage = parseFloat(key)
    const value = color[key]
    if (!Number.isFinite(percentage) || typeof value !== 'string' || value.length === 0) continue
    stops.push({ offset: Math.min(Math.max(percentage / 100, 0), 1), color: value })
  }
  stops.sort((left, right) => left.offset - right.offset)
  return stops
}

/**
 * 解析进度条画笔：
 * - 对象颜色按旧版从右到左 `createLinearGradient(size, 0, 0, 0)` 创建；
 * - 无有效停止点时回落到默认纯色，避免整圈透明；
 * - 字符串为空时同样回落，避免沿用上一次的 strokeStyle。
 */
export function resolveCirclePaint(context: Circle2DContext, color: CircleColor | null | undefined, size: number): string | CircleGradientLike {
  if (typeof color === 'string') return color.length > 0 ? color : CIRCLE_DEFAULT_COLOR
  const stops = normalizeGradientStops(color)
  if (stops.length === 0) return CIRCLE_DEFAULT_COLOR
  const gradient = context.createLinearGradient(size, 0, 0, 0)
  for (const stop of stops) gradient.addColorStop(stop.offset, stop.color)
  return gradient
}

/**
 * 与旧 `wd-circle.vue` 的绘制管道一致：
 * 1. 清空整块画布；
 * 2. 画轨道（0–2π；旧实现同样把 `!clockwise` 传给整圆 arc，方向不影响整圆外观，这里保留）；
 * 3. 进度非 0 时画进度弧，否则在进度起点画实心圆点。
 *
 * 旧 `presetCanvas` 在未传 `fill` 时把 `strokeWidth` 减半作为 `lineWidth`，并据此计算半径；
 * 传 `fill` 时使用完整 `strokeWidth` 并填充轨道路径。该几何是旧版已发布的视觉效果，
 * 本轮保持以对齐旧 Demo，不在迁移中改变观感；详见 handoff 的旧缺陷记录。
 */
export function drawCircle(context: Circle2DContext, options: CircleDrawOptions): void {
  const size = normalizeCircleSize(options.size)
  if (size <= 0) return

  const strokeWidth =
    typeof options.strokeWidth === 'number' && Number.isFinite(options.strokeWidth) ? Math.max(options.strokeWidth, 0) : CIRCLE_DEFAULT_STROKE_WIDTH
  const clockwise = options.clockwise !== false
  const linecap = normalizeStrokeLinecap(options.strokeLinecap)
  const fill = typeof options.fill === 'string' ? options.fill : ''
  const layerColor = typeof options.layerColor === 'string' && options.layerColor.length > 0 ? options.layerColor : CIRCLE_DEFAULT_LAYER_COLOR
  const progress = normalizeCircleProgress(options.progress)
  const position = size / 2

  context.clearRect(0, 0, size, size)
  strokeArc(context, position, strokeWidth, layerColor, 0, CIRCLE_PERIMETER, !clockwise, linecap, fill)

  if (progress === 0) {
    // 旧实现：0% 不画弧，只在 12 点方向画直径 strokeWidth/2 的实心圆点。
    const dotColor = resolveCirclePaint(context, options.color, size)
    const radius = strokeWidth / 4
    context.beginPath()
    context.arc(position, radius, radius, 0, CIRCLE_PERIMETER, false)
    context.fillStyle = dotColor
    context.fill()
    return
  }

  const span = CIRCLE_PERIMETER * (progress / 100)
  const endAngle = clockwise ? CIRCLE_BEGIN_ANGLE + span : 3 * Math.PI - (CIRCLE_BEGIN_ANGLE + span)
  const progressColor = resolveCirclePaint(context, options.color, size)
  strokeArc(context, position, strokeWidth, progressColor, CIRCLE_BEGIN_ANGLE, endAngle, !clockwise, linecap, '')
}

/** 旧 presetCanvas 的逐项复刻；半径按线宽内缩，fill 存在时描边后填充同一路径。 */
function strokeArc(
  context: Circle2DContext,
  position: number,
  strokeWidth: number,
  paint: string | CircleGradientLike,
  beginAngle: number,
  endAngle: number,
  anticlockwise: boolean,
  linecap: StrokeLinecapType,
  fill: string
): void {
  let lineWidth = strokeWidth
  if (!fill) lineWidth = lineWidth / 2
  const radius = Math.max(position - lineWidth / 2, 0)
  context.strokeStyle = paint
  context.lineWidth = lineWidth
  context.lineCap = linecap
  context.beginPath()
  context.arc(position, position, radius, beginAngle, endAngle, anticlockwise)
  context.stroke()
  if (fill) {
    context.lineWidth = lineWidth
    context.fillStyle = fill
    context.fill()
  }
}
