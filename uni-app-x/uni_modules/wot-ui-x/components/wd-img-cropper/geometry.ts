/**
 * wd-img-cropper 的纯几何层。
 *
 * 与旧版 `wd-img-cropper.vue` 的算法逐项对齐，并补齐旧实现没有覆盖的边界：
 * - 裁剪框按视口宽高与 `aspectRatio` 计算，宽屏时受 85% 视口高度约束；
 * - 图片盒子支持 number / `300` / `300px` / `30%`，非法输入回退“无显式尺寸”，不产生 NaN；
 * - 平移、缩放统一走一次 `clampTransform`：先保证图片覆盖裁剪框，再夹住中心点，
 *   避免双指缩放和旋转后露出背景；
 * - 角度归一化与旧版 watch 一致（四舍五入到最近的 90 度）；
 * - 导出像素 = 裁剪框逻辑尺寸 × `exportScale`，只放大这一次，不再乘 DPR。
 *
 * 这里不访问 uni API、不操作 canvas，便于在 jsdom / Node 中直接验证边界。
 */

/** 裁剪框顶部可用区域占视口高度的比例（旧版 TOP_PERCENT）。 */
export const TOP_PERCENT = 0.85
/** 裁剪框与视口左右的安全距离（旧版 offset）。 */
export const CUT_OFFSET = 20
/** 图片过渡动画时长（毫秒）。 */
export const ANIMATION_DURATION = 300
/** 默认最大缩放倍数（旧版 maxScale 默认值）。 */
export const DEFAULT_MAX_SCALE = 3

export interface Size {
  width: number
  height: number
}

export interface CutRect extends Size {
  left: number
  top: number
}

export interface TransformState {
  scale: number
  left: number
  top: number
}

export interface ExportTransform {
  /** 图片中心相对裁剪框左上角的 x（逻辑像素）。 */
  centerX: number
  /** 图片中心相对裁剪框左上角的 y（逻辑像素）。 */
  centerY: number
  /** 图片绘制宽度（逻辑像素，已含 imgScale）。 */
  drawWidth: number
  /** 图片绘制高度（逻辑像素，已含 imgScale）。 */
  drawHeight: number
  /** 旋转弧度。 */
  angleRad: number
}

/** 只接受有限正数；其余返回 null，避免 NaN 进入布局。 */
export function toPositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

/** 读取有限数值；非法值回退 fallback。 */
export function toFiniteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/** 解析 `width:height`；任一侧非法或非正数时该侧回退 1（旧版逐项回退）。 */
export function parseAspectRatio(aspectRatio: unknown): Size {
  if (typeof aspectRatio !== 'string') return { width: 1, height: 1 }
  const parts = aspectRatio.split(':')
  if (parts.length !== 2) return { width: 1, height: 1 }
  const width = Number(parts[0].trim())
  const height = Number(parts[1].trim())
  return {
    width: Number.isFinite(width) && width > 0 ? width : 1,
    height: Number.isFinite(height) && height > 0 ? height : 1
  }
}

/**
 * 在视口可用区域内按宽高比计算裁剪框。
 * 窄屏以宽度为上限；宽屏或横屏高度不够时缩小宽度并水平居中。
 */
export function computeCutRect(windowWidth: unknown, windowHeight: unknown, aspectRatio: unknown, horizontalOffset = CUT_OFFSET): CutRect {
  const ratio = parseAspectRatio(aspectRatio)
  const viewportWidth = Math.max(toFiniteOr(windowWidth, 0), 0)
  const viewportHeight = Math.max(toFiniteOr(windowHeight, 0), 0)
  const offset = typeof horizontalOffset === 'number' && Number.isFinite(horizontalOffset) && horizontalOffset >= 0 ? horizontalOffset : CUT_OFFSET
  const maxWidth = Math.max(viewportWidth - offset * 2, 0)
  const maxHeight = Math.max(viewportHeight * TOP_PERCENT, 0)

  let width = maxWidth
  let height = ratio.width > 0 ? (width * ratio.height) / ratio.width : 0
  if (maxHeight > 0 && height > maxHeight) {
    height = maxHeight
    width = (height * ratio.width) / ratio.height
  }

  return {
    width,
    height,
    left: Math.max(viewportWidth - width, 0) / 2,
    top: Math.max(maxHeight - height, 0) / 2
  }
}

/**
 * 解析图片初始尺寸：
 * - number：px；
 * - `300` / `300px`：px；
 * - `30%`：相对窗口宽/高；
 * - 空串、非法、非正数：视为未设置（旧版带 px 字符串会算出 NaN，这里明确回退）。
 */
export function parseImageLength(value: unknown, reference: number): number | null {
  if (typeof value === 'number') return toPositiveNumber(value)
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text) return null

  const percent = text.match(/^(\d+(?:\.\d+)?)\s*%$/)
  if (percent) {
    const percentValue = Number(percent[1])
    if (!Number.isFinite(percentValue) || percentValue <= 0) return null
    const base = Math.max(toFiniteOr(reference, 0), 0)
    const resolved = (base * percentValue) / 100
    return resolved > 0 ? resolved : null
  }

  const pixels = text.match(/^(\d+(?:\.\d+)?)\s*(?:px)?$/i)
  if (pixels) {
    const resolved = Number(pixels[1])
    return Number.isFinite(resolved) && resolved > 0 ? resolved : null
  }
  return null
}

/**
 * 计算图片的布局盒子（未乘 imgScale）。
 *
 * 与旧版一致：
 * - 都不设置：按裁剪框比例做“锁边”等比缩放；
 * - 只设置高度：按高度与原始比例推宽度；
 * - 设置宽度（或同时设置宽高）：以宽度为准推高度（旧版宽度分支优先）。
 */
export function computeImageBox(natural: Size, cut: CutRect, imgWidth: unknown, imgHeight: unknown, windowWidth: number, windowHeight: number): Size {
  const naturalWidth = toPositiveNumber(natural.width)
  const naturalHeight = toPositiveNumber(natural.height)
  if (!naturalWidth || !naturalHeight) return { width: 0, height: 0 }
  const naturalRatio = naturalWidth / naturalHeight

  const explicitWidth = parseImageLength(imgWidth, windowWidth)
  const explicitHeight = parseImageLength(imgHeight, windowHeight)

  let width = 0
  let height = 0
  if (!explicitWidth && !explicitHeight) {
    if (!(cut.width > 0 && cut.height > 0)) return { width: 0, height: 0 }
    const cropRatio = cut.width / cut.height
    if (naturalRatio > cropRatio) {
      height = cut.height
      width = height * naturalRatio
    } else {
      width = cut.width
      height = width / naturalRatio
    }
  } else if (!explicitWidth && explicitHeight) {
    height = explicitHeight
    width = height * naturalRatio
  } else {
    width = explicitWidth ?? 0
    height = width / naturalRatio
  }

  return {
    width: Number.isFinite(width) && width > 0 ? width : 0,
    height: Number.isFinite(height) && height > 0 ? height : 0
  }
}

/** 角度归一化：四舍五入到最近的 90 度；非数值回退 0（旧版 watch 语义）。 */
export function normalizeAngle(angle: unknown): number {
  if (typeof angle !== 'number' || !Number.isFinite(angle)) return 0
  const normalized = Math.round(angle / 90) * 90
  return normalized === 0 ? 0 : normalized
}

/** 旋转后图片占据的轴对齐宽高；角度已归一化为 90 的倍数。 */
export function rotatedBox(box: Size, angle: unknown): Size {
  const quarter = Math.round(normalizeAngle(angle) / 90)
  const odd = Math.abs(quarter) % 2 === 1
  return odd ? { width: box.height, height: box.width } : { width: box.width, height: box.height }
}

/** 覆盖裁剪框所需的最小缩放；尺寸非法时回退 1，避免 0/NaN。 */
export function coverScale(box: Size, angle: unknown, cut: CutRect): number {
  const effective = rotatedBox(box, angle)
  if (!(effective.width > 0 && effective.height > 0) || !(cut.width > 0 && cut.height > 0)) return 1
  return Math.max(cut.width / effective.width, cut.height / effective.height)
}

/** 最大缩放倍数：非法值视为不设上限；实际上限仍由覆盖比例兜底。 */
export function normalizeMaxScale(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : Number.POSITIVE_INFINITY
}

/** 导出倍率：非法或非正数回退 1；上限 10，避免异常参数生成超大位图。 */
export function normalizeExportScale(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 1
  return Math.min(10, value)
}

/** 导出图片的逻辑像素尺寸（不含 DPR）。 */
export function resolveExportPixels(cut: CutRect, exportScale: unknown): Size {
  const scale = normalizeExportScale(exportScale)
  return {
    width: Math.max(1, Math.round(cut.width * scale)),
    height: Math.max(1, Math.round(cut.height * scale))
  }
}

export interface ClampInput {
  box: Size
  angle: number
  scale: number
  left: number
  top: number
  cut: CutRect
  maxScale: number
}

/**
 * 夹住缩放与位置：
 * 1. 缩放不得小于“覆盖裁剪框”所需比例，也不得大于 maxScale（maxScale 更小时覆盖优先，同旧版）；
 * 2. 图片的可见轴对齐包围盒必须完整盖住裁剪框，中心点因此被限制在合法区间内。
 */
export function clampTransform(input: ClampInput): TransformState {
  const effective = rotatedBox(input.box, input.angle)
  const minScale = coverScale(input.box, input.angle, input.cut)
  const cap = Math.max(normalizeMaxScale(input.maxScale), minScale)
  const rawScale = typeof input.scale === 'number' && Number.isFinite(input.scale) ? input.scale : minScale
  const scale = Math.min(Math.max(rawScale, minScale), cap)

  const halfWidth = (effective.width * scale) / 2
  const halfHeight = (effective.height * scale) / 2
  // 覆盖条件：图片左边缘 ≤ 裁剪框左边、右边缘 ≥ 右边，因此中心点有下界与上界。
  const minLeft = input.cut.left + input.cut.width - halfWidth
  const maxLeft = Math.max(minLeft, input.cut.left + halfWidth)
  const minTop = input.cut.top + input.cut.height - halfHeight
  const maxTop = Math.max(minTop, input.cut.top + halfHeight)

  return {
    scale,
    left: Math.min(Math.max(toFiniteOr(input.left, minLeft), minLeft), maxLeft),
    top: Math.min(Math.max(toFiniteOr(input.top, minTop), minTop), maxTop)
  }
}

/** 裁剪框是否可用于绘制/导出。 */
export function isCutValid(cut: CutRect): boolean {
  return cut.width > 0 && cut.height > 0 && Number.isFinite(cut.left) && Number.isFinite(cut.top)
}

/**
 * 导出时把可见图上的同一变换换算到裁剪框坐标系。
 * 调用方先按实际位图缩放一次，再依次 translate → rotate → drawImage。
 */
export function resolveExportTransform(state: TransformState, box: Size, angle: number, cut: CutRect): ExportTransform {
  return {
    centerX: state.left - cut.left,
    centerY: state.top - cut.top,
    drawWidth: box.width * state.scale,
    drawHeight: box.height * state.scale,
    angleRad: (normalizeAngle(angle) * Math.PI) / 180
  }
}

/** 实际位图与期望导出尺寸的宽高比是否一致（允许 ±2% 的平台取整差异）。 */
export function isCompatibleRatio(actual: Size, expected: Size, tolerance = 0.02): boolean {
  if (!(actual.width > 0 && actual.height > 0) || !(expected.width > 0 && expected.height > 0)) return false
  return Math.abs(actual.width / actual.height - expected.width / expected.height) <= tolerance
}

/** 实际像素尺寸是否在期望值附近；用于识别“被 DPR 二次放大”或漏缩放。 */
export function isCompatiblePixelSize(actual: Size, expected: Size, toleranceRatio = 0.02, tolerancePixels = 2): boolean {
  if (!isCompatibleRatio(actual, expected)) return false
  const allowedWidth = Math.max(tolerancePixels, expected.width * toleranceRatio)
  const allowedHeight = Math.max(tolerancePixels, expected.height * toleranceRatio)
  return Math.abs(actual.width - expected.width) <= allowedWidth && Math.abs(actual.height - expected.height) <= allowedHeight
}
