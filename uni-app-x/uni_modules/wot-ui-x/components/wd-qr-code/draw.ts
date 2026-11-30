import { generateQRCode, QRErrorCorrectLevel } from './qrcode'
import type { Canvas2DLike, CanvasImageLike } from '../../adapters/canvas'
import type { QrCodeCorrectLevel } from './types'

export type QrDrawStage = 'size' | 'margin' | 'encode' | 'layout'

/** 编码或布局失败：不会继续绘制，也不会返回旧图。 */
export class QrDrawError extends Error {
  readonly stage: QrDrawStage
  readonly cause?: unknown

  constructor(stage: QrDrawStage, message: string, cause?: unknown) {
    super(message)
    this.name = 'QrDrawError'
    this.stage = stage
    this.cause = cause
  }
}

export interface QrDrawOptions {
  text: string
  size: number
  correctLevel: QrCodeCorrectLevel
  colorDark: string
  margin: number
  logo: string
  logoWidth: number
  logoHeight: number
}

export interface QrDrawHooks {
  /** 实例级编码入口；颜色和尺寸不参与编码。 */
  encode?: (text: string, level: QrCodeCorrectLevel) => boolean[][]
  /** 图片加载；失败时 reject，由本函数转成非致命 logoError。 */
  loadImage: (src: string) => Promise<CanvasImageLike>
  /** 每次 await 后检查当前实例和绘制代次，过期任务不得回写。 */
  isCurrent: () => boolean
}

/** 仅保存当前成功输入，避免跨页面或多文本缓存持续增长。 */
export function createQrEncoder() {
  let cached: { text: string; level: QrCodeCorrectLevel; modules: boolean[][] } | undefined
  return {
    encode(text: string, level: QrCodeCorrectLevel) {
      if (cached?.text === text && cached.level === level) return cached.modules
      const modules = generateQRCode(text, { errorCorrectLevel: QRErrorCorrectLevel[level] ?? QRErrorCorrectLevel.H }).modules
      cached = { text, level, modules }
      return modules
    },
    clear() {
      cached = undefined
    }
  }
}

export interface QrDrawResult {
  cancelled: boolean
  logoDrawn: boolean
  logoError?: Error
}

/**
 * 按旧版方块算法绘制模块。调用方负责底色和 fillStyle；
 * 这里只使用 W3C 2D 属性，不依赖旧版 setFillStyle/canvas-id。
 */
export async function drawQrModules(context: Canvas2DLike, options: QrDrawOptions, hooks: QrDrawHooks): Promise<QrDrawResult> {
  const { size, margin, text } = options
  if (!Number.isFinite(size) || size <= 0) {
    throw new QrDrawError('size', `无效的二维码尺寸：${String(size)}`)
  }
  if (!Number.isFinite(margin) || margin < 0 || margin * 2 >= size) {
    throw new QrDrawError('margin', `无效的二维码边距：${String(margin)}`)
  }

  let modules: boolean[][]
  try {
    modules = hooks.encode
      ? hooks.encode(text, options.correctLevel)
      : generateQRCode(text, { errorCorrectLevel: QRErrorCorrectLevel[options.correctLevel] ?? QRErrorCorrectLevel.H }).modules
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause)
    throw new QrDrawError('encode', message, cause)
  }
  if (modules.length === 0) {
    throw new QrDrawError('encode', '二维码模块为空')
  }

  const tileW = (size - margin * 2) / modules.length
  const tileH = (size - margin * 2) / modules.length
  if (!Number.isFinite(tileW) || tileW <= 0) {
    throw new QrDrawError('layout', '二维码模块尺寸无效')
  }

  context.fillStyle = options.colorDark
  drawSquareModules(context, modules, tileW, tileH, margin)

  if (!options.logo) {
    return { cancelled: false, logoDrawn: false }
  }
  if (!hooks.isCurrent()) {
    return { cancelled: true, logoDrawn: false }
  }

  try {
    const image = await hooks.loadImage(options.logo)
    if (!hooks.isCurrent()) {
      return { cancelled: true, logoDrawn: false }
    }
    drawLogo(context, image, options, size)
    return { cancelled: false, logoDrawn: true }
  } catch (cause) {
    if (!hooks.isCurrent()) {
      return { cancelled: true, logoDrawn: false }
    }
    const message = cause instanceof Error ? cause.message : String(cause)
    return { cancelled: false, logoDrawn: false, logoError: new Error(message) }
  }
}

/** 旧版按连续区间合并同色方块，减少小程序逐码点绘制指令。 */
function drawSquareModules(context: Canvas2DLike, modules: boolean[][], tileW: number, tileH: number, margin: number) {
  for (let row = 0; row < modules.length; row++) {
    let runStart = -1
    for (let col = 0; col <= modules[row].length; col++) {
      if (modules[row][col]) {
        if (runStart === -1) runStart = col
        continue
      }
      if (runStart === -1) continue

      const x = Math.ceil(runStart * tileW) + margin
      const y = Math.ceil(row * tileH) + margin
      const width = Math.ceil(col * tileW) - Math.ceil(runStart * tileW)
      const height = Math.ceil((row + 1) * tileH) - Math.ceil(row * tileH)
      context.fillRect(x, y, width, height)
      runStart = -1
    }
  }
}

/** 首交付只保留旧版基础 logo：白色 4px 内边距 + 居中图片。 */
function drawLogo(context: Canvas2DLike, image: CanvasImageLike, options: QrDrawOptions, size: number) {
  const fallback = size * 0.2
  const logoWidth = validLength(options.logoWidth) ? options.logoWidth : fallback
  const logoHeight = validLength(options.logoHeight) ? options.logoHeight : logoWidth
  const logoX = (size - logoWidth) / 2
  const logoY = (size - logoHeight) / 2
  const padding = 4

  context.fillStyle = '#FFFFFF'
  context.fillRect(logoX - padding, logoY - padding, logoWidth + padding * 2, logoHeight + padding * 2)
  context.drawImage(image, logoX, logoY, logoWidth, logoHeight)
}

function validLength(value: number): boolean {
  return Number.isFinite(value) && value > 0
}
