import type { Watermark2DContext, WatermarkImageLike } from './draw'

/**
 * wd-watermark 的局部 Canvas 适配。
 *
 * 只服务本组件，不改公共 `adapters/canvas` 底座：
 * - uni-app x 的 canvas 走 W3C 2D 语义，用 `uni.createCanvasContextAsync({ id, component })`
 *   获取上下文，`CanvasContext.getContext('2d')` 在 App/Web/微信公开可用；
 * - 旧版 `canvas-id` + `createCanvasContext` / `document.createElement('canvas')`
 *   属于旧小程序或浏览器方案，不作为 App 主路径；
 * - 绘制按逻辑 px 进行，位图按 DPR 放大后只 scale 一次；
 * - 获取上下文、加载图片、卸载都会明确结束等待，不留下永久 pending。
 *
 * 依据（HBuilder V Alpha 5.33.2026102115-alpha 类型与当前官方文档）：
 * CanvasContext.getContext / toDataURL / createImage、CanvasRenderingContext2D
 * 的 fillText / measureText / drawImage / clip / rotate / translate / scale
 * 在 Web / Android / iOS / HarmonyOS 均有支持记录；微信通过公开 CanvasContext.toDataURL 快照参与普通布局，不使用离屏画布。
 */

export type WatermarkCanvasErrorCode = 'invalid-size' | 'canvas-unavailable' | 'context-unavailable' | 'image-load-failed' | 'timeout' | 'disposed'

export class WatermarkCanvasError extends Error {
  readonly code: WatermarkCanvasErrorCode
  readonly cause?: unknown

  constructor(code: WatermarkCanvasErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'WatermarkCanvasError'
    this.code = code
    this.cause = cause
  }
}

export interface WatermarkCanvasElement {
  width: number
  height: number
}

export interface WatermarkImageHandle extends WatermarkImageLike {
  src: string
  onload: (() => void) | null
  onerror: ((error?: unknown) => void) | null
  crossOrigin?: string
}

export interface WatermarkSurfaceContext extends Watermark2DContext {
  draw?: () => void
  readonly canvas: WatermarkCanvasElement
  scale: (x: number, y: number) => void
  setTransform?: (a: number, b: number, c: number, d: number, e: number, f: number) => void
  resetTransform?: () => void
}

interface WatermarkContextLike {
  getContext: (type: '2d') => WatermarkSurfaceContext | null
  toDataURL?: () => string
  createImage?: () => WatermarkImageHandle
}

export interface WatermarkCanvasSurface {
  readonly context: WatermarkSurfaceContext
  readonly canvas: WatermarkCanvasElement
  readonly dpr: number
  readonly disposed: boolean
  /** 按逻辑尺寸与 DPR 重设位图，重置变换后只 scale 一次；返回实际位图尺寸。 */
  prepare: (width: number, height: number) => { pixelWidth: number; pixelHeight: number }
  /** 创建并加载图片；失败、超时、取消或销毁都会 reject。 */
  loadImage: (src: string) => Promise<WatermarkImageHandle>
  toDataURL: () => string
  dispose: () => void
}

interface WatermarkCanvasUniApi {
  createCanvasContextAsync?: (options: {
    id: string
    component?: unknown
    success?: (context: WatermarkContextLike) => void
    fail?: (error: { errMsg?: string } | undefined) => void
    complete?: () => void
  }) => void
  getWindowInfo?: () => { pixelRatio?: number } | undefined
  getDeviceInfo?: () => { devicePixelRatio?: number } | undefined
  getSystemInfoSync?: () => { pixelRatio?: number } | undefined
}

export interface AcquireWatermarkCanvasOptions {
  id: string
  component?: unknown
  /** 等待异步上下文的超时；不回调也按失败结束。 */
  timeout?: number
  /** 组件卸载或重建后让晚到回调立即失效。 */
  isCancelled?: () => boolean
}

const DEFAULT_TIMEOUT = 1200
const IMAGE_TIMEOUT = 10000

let watermarkCanvasSequence = 0

/** 模块级自增 + 随机后缀：同毫秒创建的多实例不会共享节点 id。 */
export function createWatermarkId(prefix: string): string {
  watermarkCanvasSequence += 1
  const random = Math.random().toString(36).slice(2, 8)
  return `wd-watermark-${prefix}-${Date.now().toString(36)}-${watermarkCanvasSequence}-${random}`
}

/** 读取 DPR，缺失或非法时回退 1；不按浏览器全局推断原生端能力。 */
export function readWatermarkPixelRatio(): number {
  const api = uni as unknown as WatermarkCanvasUniApi
  const ratio =
    safely(() => api.getWindowInfo?.()?.pixelRatio) ??
    safely(() => api.getDeviceInfo?.()?.devicePixelRatio) ??
    safely(() => api.getSystemInfoSync?.()?.pixelRatio) ??
    1
  return typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 ? ratio : 1
}

/** 获取画布；节点缺失、上下文失败、无 API 或超时都 reject。 */
export function createWatermarkCanvasSurface(options: AcquireWatermarkCanvasOptions): Promise<WatermarkCanvasSurface> {
  const { id, component } = options
  const timeout = options.timeout ?? DEFAULT_TIMEOUT
  const isCancelled = options.isCancelled ?? (() => false)
  // H5 摇树只识别静态的 uni.xxx 引用，检查和调用都不能通过 uni 的对象别名；
  // 保留内联类型断言以兼容 @dcloudio/types 中尚未补齐 createCanvasContextAsync 声明的版本。
  return new Promise<WatermarkCanvasSurface>((resolve, reject) => {
    if (typeof (uni as unknown as WatermarkCanvasUniApi).createCanvasContextAsync !== 'function') {
      reject(new WatermarkCanvasError('canvas-unavailable', '当前平台没有 uni.createCanvasContextAsync'))
      return
    }

    let settled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const finish = (error: WatermarkCanvasError | null, context?: WatermarkContextLike) => {
      if (settled) return
      settled = true
      if (timer !== null) clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      try {
        resolve(createSurfaceFromContext(context as WatermarkContextLike, isCancelled))
      } catch (cause) {
        reject(cause instanceof WatermarkCanvasError ? cause : new WatermarkCanvasError('context-unavailable', 'Canvas 2D 上下文初始化失败', cause))
      }
    }

    timer = setTimeout(() => {
      finish(new WatermarkCanvasError('timeout', `获取 Canvas 上下文超时：${id}`))
    }, timeout)

    try {
      ;(uni as unknown as WatermarkCanvasUniApi).createCanvasContextAsync?.({
        id,
        component,
        success: (context) => {
          if (isCancelled()) {
            finish(new WatermarkCanvasError('disposed', 'Canvas 初始化已取消'))
            return
          }
          finish(null, context)
        },
        fail: (error) => {
          finish(new WatermarkCanvasError('context-unavailable', error?.errMsg || `Canvas 节点未就绪：${id}`, error))
        }
      })
    } catch (cause) {
      finish(new WatermarkCanvasError('canvas-unavailable', '获取 Canvas 上下文失败', cause))
    }
  })
}

function createSurfaceFromContext(context: WatermarkContextLike, isCancelled: () => boolean): WatermarkCanvasSurface {
  if (!context || typeof context.getContext !== 'function') {
    throw new WatermarkCanvasError('context-unavailable', 'CanvasContext 无效')
  }
  const drawingContext = context.getContext('2d')
  if (!drawingContext) {
    throw new WatermarkCanvasError('context-unavailable', '无法获取 Canvas 2D 上下文')
  }
  const element = drawingContext.canvas
  if (!element) {
    throw new WatermarkCanvasError('context-unavailable', 'Canvas 绘图上下文缺少 canvas 元素')
  }

  let disposed = false
  let currentDpr = readWatermarkPixelRatio()
  const pendingImages = new Set<(error: WatermarkCanvasError) => void>()

  const surface: WatermarkCanvasSurface = {
    context: drawingContext,
    canvas: element,
    get dpr() {
      return currentDpr
    },
    get disposed() {
      return disposed
    },
    prepare(width: number, height: number) {
      assertUsable()
      // 每次 prepare 重新读取 DPR：窗口/缩放变化后，后续重建使用新值；
      // 每次都先重置变换，已绘制帧不会被重复缩放。
      currentDpr = readWatermarkPixelRatio()
      const pixelWidth = Math.max(1, Math.round(width * currentDpr))
      const pixelHeight = Math.max(1, Math.round(height * currentDpr))
      // App 类型声明可能把 width/height 标为只读；平台拒绝赋值时保留上下文能力，
      // 由目标端视觉验收暴露差异，而不是静默改换绘制坐标系。
      safely(() => {
        if (element.width !== pixelWidth) element.width = pixelWidth
      })
      safely(() => {
        if (element.height !== pixelHeight) element.height = pixelHeight
      })
      resetTransform(drawingContext)
      drawingContext.scale(currentDpr, currentDpr)
      return { pixelWidth, pixelHeight }
    },
    loadImage(src: string) {
      return loadCanvasImage(context, src, () => disposed || isCancelled(), pendingImages)
    },
    toDataURL() {
      assertUsable()
      if (!context.toDataURL) throw new WatermarkCanvasError('canvas-unavailable', 'Canvas 不支持快照')
      const result = context.toDataURL()
      if (!result.startsWith('data:image/png;base64,')) throw new WatermarkCanvasError('canvas-unavailable', 'Canvas 快照无效')
      return result
    },
    dispose() {
      if (disposed) return
      disposed = true
      const error = new WatermarkCanvasError('disposed', 'Canvas 已销毁')
      for (const rejectImage of Array.from(pendingImages)) rejectImage(error)
      pendingImages.clear()
    }
  }

  function assertUsable() {
    if (disposed || isCancelled()) {
      throw new WatermarkCanvasError('disposed', 'Canvas 已销毁')
    }
  }

  return surface
}

function loadCanvasImage(
  context: WatermarkContextLike,
  src: string,
  isCancelled: () => boolean,
  pendingImages: Set<(error: WatermarkCanvasError) => void>
): Promise<WatermarkImageHandle> {
  if (!src) return Promise.reject(new WatermarkCanvasError('image-load-failed', '图片地址为空'))
  if (isCancelled()) return Promise.reject(new WatermarkCanvasError('disposed', 'Canvas 已销毁'))

  let image: WatermarkImageHandle | null = null
  try {
    image = typeof context.createImage === 'function' ? context.createImage() : null
  } catch (cause) {
    return Promise.reject(new WatermarkCanvasError('image-load-failed', '当前平台无法创建 Canvas 图片对象', cause))
  }
  if (!image) return Promise.reject(new WatermarkCanvasError('image-load-failed', '当前平台缺少 CanvasContext.createImage'))

  return new Promise<WatermarkImageHandle>((resolve, reject) => {
    let settled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const finish = (error: WatermarkCanvasError | null) => {
      if (settled) return
      settled = true
      if (timer !== null) clearTimeout(timer)
      pendingImages.delete(fail)
      image!.onload = null
      image!.onerror = null
      if (error) reject(error)
      else resolve(image as WatermarkImageHandle)
    }
    const fail = (error: WatermarkCanvasError) => finish(error)
    timer = setTimeout(() => {
      finish(new WatermarkCanvasError('image-load-failed', `图片加载超时：${src}`))
    }, IMAGE_TIMEOUT)
    pendingImages.add(fail)

    image.onload = () => {
      if (isCancelled()) {
        finish(new WatermarkCanvasError('disposed', 'Canvas 已销毁'))
        return
      }
      finish(null)
    }
    image.onerror = (cause) => {
      finish(new WatermarkCanvasError('image-load-failed', `图片加载失败：${src}`, cause))
    }
    try {
      // 只设置公开的 crossOrigin；不向 URL 追加 timestamp 等参数，避免破坏签名地址。
      if (typeof image.crossOrigin === 'string') image.crossOrigin = 'anonymous'
      image.src = src
    } catch (cause) {
      finish(new WatermarkCanvasError('image-load-failed', `图片加载失败：${src}`, cause))
    }
  })
}

/** 重设变换；优先 setTransform，缺失时用 resetTransform，保证每次绘制只有一次 scale。 */
function resetTransform(context: WatermarkSurfaceContext): void {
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
