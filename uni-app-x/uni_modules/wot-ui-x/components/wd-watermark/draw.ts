import type { WatermarkLayout } from './types'

/**
 * wd-watermark 的平铺绘制。
 *
 * 旧版把一块水印画到 canvas 上，再通过 CSS `background-image` +
 * `background-repeat` 平铺。uni-app x 的 CSS 只支持 `background-image:
 * linear-gradient()`，`background-repeat` / `background-size` 不在 x CSS 清单内，
 * 不能把 H5 的重复背景直接当作 App 能力。这里改为“一块覆盖层的 canvas 内
 * 按相同几何直接平铺绘制”，节点数恒为 1，不随页面内容增长。
 *
 * 旧 tile 几何（源码事实）：
 * - grid：tile = width+gutterX × height+gutterY，内容居中于 `width × height`
 *   的内容区（不是含 gutter 的 tile 中心）。
 * - staggered：canvas 为 2 列 × 2 行，只在左上与右下两格绘制同一内容，
 *   再整体重复；因此横向每隔 2×tile 宽出现一次，纵向每隔 1×tile 高出现一次，
 *   相邻行的水平位置相差 1×tile 宽。本实现按该 2×2 block 复现同一交错。
 *
 * 坐标系使用逻辑 px：画布位图按 DPR 放大后只 `scale(dpr, dpr)` 一次，
 * 不再像旧版那样把字号、宽高、图片尺寸各自乘一次 DPR。
 */

export interface WatermarkImageLike {
  width?: number
  height?: number
}

/** 只声明本组件真正使用的 W3C 2D 能力，避免依赖 DOM/浏览器专属类型。 */
export interface Watermark2DContext {
  canvas?: { width: number; height: number }
  font: string
  fillStyle: string
  textAlign: string
  textBaseline: string
  save: () => void
  restore: () => void
  translate: (x: number, y: number) => void
  rotate: (angle: number) => void
  beginPath: () => void
  rect: (x: number, y: number, width: number, height: number) => void
  clip: () => void
  clearRect: (x: number, y: number, width: number, height: number) => void
  fillText: (text: string, x: number, y: number) => void
  measureText: (text: string) => { width: number }
  drawImage: (image: WatermarkImageLike, dx: number, dy: number, dWidth: number, dHeight: number) => void
}

export interface WatermarkTileOptions {
  width: number
  height: number
  gutterX: number
  gutterY: number
  layout: WatermarkLayout
}

export interface WatermarkTextOptions extends WatermarkTileOptions {
  areaWidth: number
  areaHeight: number
  content: string
  color: string
  size: number
  fontStyle: string
  fontWeight: string | number
  fontFamily: string
  rotate: number
}

export interface WatermarkImageOptions extends WatermarkTileOptions {
  areaWidth: number
  areaHeight: number
  imageWidth: number
  imageHeight: number
  rotate: number
}

export interface WatermarkTileCopy {
  /** 相对 block 左上角的内容中心 X。 */
  x: number
  /** 相对 block 左上角的内容中心 Y。 */
  y: number
}

export interface WatermarkTileGeometry {
  /** 单个内容块（含 gutter）的逻辑宽。 */
  tileWidth: number
  /** 单个内容块（含 gutter）的逻辑高。 */
  tileHeight: number
  /** 平铺重复单元的逻辑宽；staggered 为 2×tileWidth。 */
  blockWidth: number
  /** 平铺重复单元的逻辑高；staggered 为 2×tileHeight。 */
  blockHeight: number
  columns: number
  rows: number
  staggered: boolean
  copies: WatermarkTileCopy[]
  blocks: { x: number; y: number }[]
}

/**
 * 病态小 tile（例如 width/height=1）会产生海量重复块。
 * 限制总块数，避免单次绘制拖垮原生渲染；正常尺寸不会触达该上限。
 */
export const MAX_WATERMARK_BLOCKS = 4096

/** 计算平铺几何；区域或 tile 非法时返回 null，由调用方保持透明而不是抛错。 */
export function resolveWatermarkTileGeometry(
  options: WatermarkTileOptions & { areaWidth: number; areaHeight: number }
): WatermarkTileGeometry | null {
  const areaWidth = finitePositive(options.areaWidth)
  const areaHeight = finitePositive(options.areaHeight)
  if (areaWidth <= 0 || areaHeight <= 0) return null

  const contentWidth = Math.max(0, finite(options.width, 100))
  const contentHeight = Math.max(0, finite(options.height, 100))
  const tileWidth = Math.max(1, contentWidth + finite(options.gutterX, 0))
  const tileHeight = Math.max(1, contentHeight + finite(options.gutterY, 0))
  const staggered = options.layout === 'staggered'
  const blockWidth = staggered ? tileWidth * 2 : tileWidth
  const blockHeight = staggered ? tileHeight * 2 : tileHeight

  let columns = Math.max(1, Math.ceil(areaWidth / blockWidth))
  let rows = Math.max(1, Math.ceil(areaHeight / blockHeight))
  if (columns * rows > MAX_WATERMARK_BLOCKS) {
    columns = Math.min(columns, MAX_WATERMARK_BLOCKS)
    rows = Math.max(1, Math.min(rows, Math.floor(MAX_WATERMARK_BLOCKS / columns)))
  }

  // 旧版内容始终居中于 width/height 内容区；gutter 只扩大 tile，不改变内容位置。
  const copies: WatermarkTileCopy[] = [{ x: contentWidth / 2, y: contentHeight / 2 }]
  if (staggered) {
    copies.push({ x: tileWidth + contentWidth / 2, y: tileHeight + contentHeight / 2 })
  }

  const blocks: { x: number; y: number }[] = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      blocks.push({ x: column * blockWidth, y: row * blockHeight })
    }
  }

  return { tileWidth, tileHeight, blockWidth, blockHeight, columns, rows, staggered, copies, blocks }
}

/**
 * 按旧版逐字符换行：累计宽度超过内容区宽度时换行，中文、英文长词都按字符断开。
 * 与旧版差异仅在用 `Array.from` 迭代码点，避免把代理对（emoji）拆成半个字符；
 * 普通中文、英文与旧行为一致。
 */
export function wrapWatermarkLines(ctx: Watermark2DContext, content: string, maxWidth: number): string[] {
  if (typeof content !== 'string' || content.length === 0) return []
  const limit = Number.isFinite(maxWidth) ? maxWidth : 0
  const lines: string[] = []
  let current = ''
  for (const char of Array.from(content)) {
    const test = current + char
    const width = readTextWidth(ctx, test)
    if (width > limit && current.length > 0) {
      lines.push(current)
      current = char
    } else {
      current = test
    }
  }
  lines.push(current)
  return lines
}

/** 旧版字体串；去掉旧版混入的 line-height（App 的 canvas font 只保证 size/family/weight）。 */
export function buildWatermarkFont(fontStyle: string, fontWeight: string | number, fontSize: number, fontFamily: string): string {
  return `${fontStyle} normal ${fontWeight} ${fontSize}px ${fontFamily}`
}

/** 清空并绘制文字水印；空内容只清空，不保留上一帧。 */
export function drawWatermarkText(ctx: Watermark2DContext, options: WatermarkTextOptions): boolean {
  const geometry = resolveWatermarkTileGeometry(options)
  if (!geometry) return false

  const areaWidth = finitePositive(options.areaWidth)
  const areaHeight = finitePositive(options.areaHeight)
  ctx.clearRect(0, 0, areaWidth, areaHeight)

  const content = typeof options.content === 'string' ? options.content : ''
  if (content.length === 0) return true

  const contentWidth = Math.max(0, finite(options.width, 100))
  const fontSize = Math.max(0, finite(options.size, 14))
  const font = buildWatermarkFont(options.fontStyle, options.fontWeight, fontSize, options.fontFamily)
  const lines = wrapWatermarkLines(ctx, content, contentWidth)
  const lineHeight = fontSize * 1.2
  const totalHeight = lines.length * lineHeight
  const startY = -totalHeight / 2 + lineHeight / 2
  const angle = (Math.PI / 180) * finite(options.rotate, -25)

  for (const block of geometry.blocks) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(block.x, block.y, geometry.blockWidth, geometry.blockHeight)
    ctx.clip()
    for (const copy of geometry.copies) {
      ctx.save()
      ctx.translate(block.x + copy.x, block.y + copy.y)
      ctx.rotate(angle)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = font
      ctx.fillStyle = options.color
      for (let index = 0; index < lines.length; index++) {
        // 旧版以 fontSize*1.2 为行高，所有行围绕内容中心垂直居中。
        ctx.fillText(lines[index], 0, startY + index * lineHeight)
      }
      ctx.restore()
    }
    ctx.restore()
  }
  return true
}

/** 清空并绘制图片水印；图片加载失败由调用方决定是否保持透明。 */
export function drawWatermarkImage(ctx: Watermark2DContext, image: WatermarkImageLike, options: WatermarkImageOptions): boolean {
  const geometry = resolveWatermarkTileGeometry(options)
  if (!geometry) return false

  const areaWidth = finitePositive(options.areaWidth)
  const areaHeight = finitePositive(options.areaHeight)
  ctx.clearRect(0, 0, areaWidth, areaHeight)

  const imageWidth = Math.max(0, finite(options.imageWidth, 100))
  const imageHeight = Math.max(0, finite(options.imageHeight, 100))
  const angle = (Math.PI / 180) * finite(options.rotate, -25)

  for (const block of geometry.blocks) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(block.x, block.y, geometry.blockWidth, geometry.blockHeight)
    ctx.clip()
    for (const copy of geometry.copies) {
      ctx.save()
      ctx.translate(block.x + copy.x, block.y + copy.y)
      ctx.rotate(angle)
      ctx.drawImage(image, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight)
      ctx.restore()
    }
    ctx.restore()
  }
  return true
}

function readTextWidth(ctx: Watermark2DContext, text: string): number {
  try {
    const metrics = ctx.measureText(text)
    const width = metrics && typeof metrics.width === 'number' ? metrics.width : 0
    return Number.isFinite(width) ? width : 0
  } catch {
    return 0
  }
}

function finite(value: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function finitePositive(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}
