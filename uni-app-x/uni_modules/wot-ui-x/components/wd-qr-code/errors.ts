import { CanvasAdapterError } from '../../adapters/canvas'

/** 组件对外错误的阶段，便于 Demo 与测试区分绘制、图片和导出失败。 */
export type QrCodeErrorStage = 'canvas' | 'context' | 'size' | 'margin' | 'encode' | 'layout' | 'logo' | 'export' | 'cancelled'

/** 统一错误类型；不吞掉底层 cause，也不把失败包装成成功。 */
export class QrCodeError extends Error {
  readonly stage: QrCodeErrorStage
  readonly cause?: unknown

  constructor(stage: QrCodeErrorStage, message: string, cause?: unknown) {
    super(message)
    this.name = 'QrCodeError'
    this.stage = stage
    this.cause = cause
  }
}

/** 把适配器错误映射为组件阶段；未知错误保持为绘制失败。 */
export function toQrCodeError(error: unknown, fallbackStage: QrCodeErrorStage = 'canvas'): QrCodeError {
  if (error instanceof QrCodeError) return error
  if (error instanceof CanvasAdapterError) {
    if (error.code === 'invalid-size') return new QrCodeError('size', error.message, error)
    if (error.code === 'canvas-node-not-found' || error.code === 'timeout') return new QrCodeError('canvas', error.message, error)
    if (error.code === 'context-unavailable') return new QrCodeError('context', error.message, error)
    if (error.code === 'image-load-failed') return new QrCodeError('logo', error.message, error)
    if (error.code === 'export-cancelled') return new QrCodeError('cancelled', error.message, error)
    if (error.code.startsWith('export-')) return new QrCodeError('export', error.message, error)
    if (error.code === 'disposed') return new QrCodeError('cancelled', error.message, error)
    return new QrCodeError(fallbackStage, error.message, error)
  }
  const message = error instanceof Error ? error.message : String(error)
  return new QrCodeError(fallbackStage, message, error)
}
