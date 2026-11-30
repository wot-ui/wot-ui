import type { Signature2DContext } from './draw'

/**
 * wd-signature 的局部 Canvas 适配。
 *
 * 只服务本组件，不改公共 `adapters/canvas` 底座，也不引入旧 `common/canvasHelper`：
 * - uni-app x 的 canvas 是 W3C 2D 语义，上下文用 `uni.createCanvasContextAsync({ id, component })` 获取；
 * - `CanvasContext.getContext('2d')` 在 App / Web / 微信公开可用（x 4.25 / 4.25 / 4.41，见 handoff）；
 * - 旧版 `canvas-id` + `uni.createCanvasContext` 属于旧小程序规范，不作为 x 主路径；
 * - 新版规范要求调用方自行处理高清屏，因此这里统一设置像素尺寸、重置变换并只 scale 一次。
 *
 * 与圆形/二维码适配器不同，签名板是任意矩形且需要按导出倍率重设位图，
 * 所以 `prepare(width, height, scale)` 接受宽高与缩放因子，并返回实际写入的像素尺寸。
 *
 * 初始化失败、超时、取消都会明确 reject，组件据此结束等待，不留下永久 pending 的 Promise。
 */

export type SignatureCanvasErrorCode = 'canvas-unavailable' | 'context-unavailable' | 'timeout' | 'disposed'

export class SignatureCanvasError extends Error {
  readonly code: SignatureCanvasErrorCode
  readonly cause?: unknown

  constructor(code: SignatureCanvasErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'SignatureCanvasError'
    this.code = code
    this.cause = cause
  }
}

/** canvas 元素最小接口；`toDataURL` 仅 App/Web 支持，微信走 canvasToTempFilePath。 */
export interface SignatureCanvasElement {
  width: number
  height: number
  toDataURL?: (type?: string, quality?: number) => string
}

/** 2D 上下文接口：在绘制管道之上补充尺寸与变换能力。 */
export interface SignatureSurfaceContext extends Signature2DContext {
  readonly canvas: SignatureCanvasElement
  draw?: () => void
  scale: (x: number, y: number) => void
  setTransform?: (a: number, b: number, c: number, d: number, e: number, f: number) => void
  resetTransform?: () => void
  save?: () => void
  restore?: () => void
}

interface SignatureCanvasContextLike {
  getContext: (type: '2d') => SignatureSurfaceContext | null
}

interface SignatureCanvasUniApi {
  createCanvasContextAsync?: (options: {
    id: string
    component?: unknown
    success?: (context: SignatureCanvasContextLike) => void
    fail?: (error: { errMsg?: string } | undefined) => void
    complete?: () => void
  }) => void
  getWindowInfo?: () => { pixelRatio?: number } | undefined
  getDeviceInfo?: () => { devicePixelRatio?: number } | undefined
  getSystemInfoSync?: () => { pixelRatio?: number } | undefined
}

declare const uni: SignatureCanvasUniApi

export interface AcquireSignatureCanvasOptions {
  id: string
  component?: unknown
  /** 等待异步上下文的超时；不回调也按失败结束。 */
  timeout?: number
  /** 组件卸载或重建后让晚到回调立即失效。 */
  isCancelled?: () => boolean
}

/** 位图尺寸与缩放因子的快照，供导出校验使用。 */
export interface SignatureSurfaceSize {
  pixelWidth: number
  pixelHeight: number
  scale: number
  dpr: number
}

export interface SignatureCanvas {
  readonly context: SignatureSurfaceContext
  readonly element: SignatureCanvasElement
  readonly dpr: number
  readonly disposed: boolean
  /**
   * 按逻辑尺寸与缩放因子重设位图，重置变换后只 scale 一次。
   * `scale` 缺省为设备像素比；导出时传入 `exportScale * dpr`。
   */
  prepare: (width: number, height: number, scale?: number) => SignatureSurfaceSize
  dispose: () => void
}

let signatureCanvasSequence = 0

/** 模块级自增 + 随机后缀：同毫秒创建的多实例也不会共享 canvas id。 */
export function createSignatureCanvasId(): string {
  signatureCanvasSequence += 1
  const random = Math.random().toString(36).slice(2, 8)
  return `wd-signature-${Date.now().toString(36)}-${signatureCanvasSequence}-${random}`
}

/** 读取 DPR，缺失或非法时回退 1；不根据浏览器全局推断原生端能力。 */
export function readSignaturePixelRatio(): number {
  const api = uni as unknown as SignatureCanvasUniApi
  const ratio =
    safely(() => api.getWindowInfo?.()?.pixelRatio) ??
    safely(() => api.getDeviceInfo?.()?.devicePixelRatio) ??
    safely(() => api.getSystemInfoSync?.()?.pixelRatio) ??
    1
  return typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 ? ratio : 1
}

/** 获取画布；上下文失败、无 API 或超时都 reject。 */
export function acquireSignatureCanvas(options: AcquireSignatureCanvasOptions): Promise<SignatureCanvas> {
  const { id, component } = options
  const timeout = options.timeout ?? 1000
  const isCancelled = options.isCancelled ?? (() => false)

  return new Promise<SignatureCanvas>((resolve, reject) => {
    // 显式引用 API，让 Web 生产构建保留画布上下文实现。
    if (typeof uni.createCanvasContextAsync !== 'function') {
      reject(new SignatureCanvasError('canvas-unavailable', '当前平台没有 uni.createCanvasContextAsync'))
      return
    }

    let settled = false
    const timer = setTimeout(() => {
      finish(new SignatureCanvasError('timeout', `获取 Canvas 上下文超时：${id}`))
    }, timeout)
    const finish = (error: SignatureCanvasError | null, context?: SignatureCanvasContextLike) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      try {
        resolve(createCanvasFromContext(context as SignatureCanvasContextLike, isCancelled))
      } catch (cause) {
        reject(cause instanceof SignatureCanvasError ? cause : new SignatureCanvasError('context-unavailable', 'Canvas 2D 上下文初始化失败', cause))
      }
    }

    try {
      uni.createCanvasContextAsync({
        id,
        component,
        success: (context) => {
          if (isCancelled()) {
            finish(new SignatureCanvasError('disposed', 'Canvas 初始化已取消'))
            return
          }
          finish(null, context)
        },
        fail: (error) => {
          finish(new SignatureCanvasError('context-unavailable', error?.errMsg || `Canvas 节点未就绪：${id}`, error))
        }
      })
    } catch (cause) {
      finish(new SignatureCanvasError('canvas-unavailable', '获取 Canvas 上下文失败', cause))
    }
  })
}

function createCanvasFromContext(context: SignatureCanvasContextLike, isCancelled: () => boolean): SignatureCanvas {
  if (!context || typeof context.getContext !== 'function') {
    throw new SignatureCanvasError('context-unavailable', 'CanvasContext 无效')
  }
  const drawingContext = context.getContext('2d')
  if (!drawingContext) {
    throw new SignatureCanvasError('context-unavailable', '无法获取 Canvas 2D 上下文')
  }
  const element = drawingContext.canvas
  if (!element) {
    throw new SignatureCanvasError('context-unavailable', 'Canvas 绘图上下文缺少 canvas 元素')
  }

  let disposed = false
  let currentDpr = readSignaturePixelRatio()
  const canvas: SignatureCanvas = {
    context: drawingContext,
    element,
    get dpr() {
      return currentDpr
    },
    get disposed() {
      return disposed
    },
    prepare(width: number, height: number, scale?: number) {
      if (disposed || isCancelled()) throw new SignatureCanvasError('disposed', 'Canvas 已销毁')
      const logicalWidth = Number.isFinite(width) && width > 0 ? width : 0
      const logicalHeight = Number.isFinite(height) && height > 0 ? height : 0
      const factor = typeof scale === 'number' && Number.isFinite(scale) && scale > 0 ? scale : readSignaturePixelRatio()
      currentDpr = factor
      const pixelWidth = Math.max(1, Math.round(logicalWidth * factor))
      const pixelHeight = Math.max(1, Math.round(logicalHeight * factor))
      // App 类型声明把 width/height 标为只读；真实平台拒绝赋值时保留上下文能力，
      // 由导出尺寸校验与目标端视觉验收暴露差异，而不是在此静默改换绘制坐标系。
      safely(() => {
        if (element.width !== pixelWidth) element.width = pixelWidth
      })
      safely(() => {
        if (element.height !== pixelHeight) element.height = pixelHeight
      })
      resetTransform(drawingContext)
      drawingContext.scale(factor, factor)
      return { pixelWidth, pixelHeight, scale: factor, dpr: factor }
    },
    dispose() {
      disposed = true
    }
  }
  return canvas
}

/** 重设变换；优先 setTransform，缺失时用 resetTransform，保证每次绘制只有一次 scale。 */
function resetTransform(context: SignatureSurfaceContext): void {
  if (typeof context.setTransform === 'function') context.setTransform(1, 0, 0, 1, 0, 0)
  else if (typeof context.resetTransform === 'function') context.resetTransform()
}

function safely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}
