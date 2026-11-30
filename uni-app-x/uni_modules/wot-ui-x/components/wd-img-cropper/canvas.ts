/**
 * wd-img-cropper 的局部矩形 Canvas 适配（公开异步 context / createImage / 2D 绘制）。
 *
 * 为什么不在组件里直接复用 `adapters/canvas.ts`：
 * - 共享适配器是方形 PNG surface（`prepare(size)` / `exportPng(expectedPixelSize)`），
 *   裁剪需要任意矩形、彩色内容以及 PNG/JPEG 两种编码；
 * - 共享 `canvas-export.ts` 也会把 PNG 尺寸当作正方形校验；
 * - 任务禁止改共享接口，因此本组件自带矩形适配，只在组件目录内使用。
 *
 * 运行时能力依据本地 HBuilder V Alpha 文档（uni-app x）：
 * - `uni.createCanvasContextAsync({ id, component })`：Web 4.25 / 微信 4.41 / Android 4.25 / iOS 4.25 / HarmonyOS 4.61；
 * - `CanvasContext.getContext('2d')`：同上；`createImage()`：同上；
 * - `UniCanvasElement.width/height` 在 App 只读，位图随布局尺寸生成；
 * - 新版 canvas 需调用方自行处理高清屏：这里统一重置变换，只 scale 一次；
 * - `CanvasContext.toDataURL()` 无 type/quality；`UniCanvasElement.toDataURL(type, quality)`
 *   在 Web/Android/iOS/HarmonyOS 可用（App-Android 的 onLoad/onMount 中不可调用）。
 *
 * 失败、超时、取消都会明确 reject，组件据此结束等待，不留下永久 pending 的 Promise；
 * 晚到回调通过 isCancelled 判定后 dispose，不产生绘制。
 */

export type ImgCropperCanvasErrorCode = 'canvas-unavailable' | 'context-unavailable' | 'timeout' | 'disposed' | 'image-load-failed'

/** 适配层明确错误；调用方据此决定 emit error 或结束导出，不返回假成功。 */
export class ImgCropperCanvasError extends Error {
  readonly code: ImgCropperCanvasErrorCode
  readonly cause?: unknown

  constructor(code: ImgCropperCanvasErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'ImgCropperCanvasError'
    this.code = code
    this.cause = cause
  }
}

/** canvas 元素最小接口；App 的 width/height 只读，赋值失败不视为致命错误。 */
export interface ImgCropperCanvasElement {
  width: number
  height: number
  toDataURL?: (type?: string, quality?: number) => string
}

/** Canvas 图片对象；`src` 赋值后由 onload/onerror 异步回传。 */
export interface ImgCropperCanvasImage {
  src: string
  onload: (() => void) | null
  onerror: ((error?: unknown) => void) | null
  crossOrigin?: string
  width?: number
  height?: number
}

/** 本组件用到的 2D 能力；不假设平台支持路径、渐变或滤镜。 */
export interface ImgCropper2DContext {
  readonly canvas: ImgCropperCanvasElement
  fillStyle: string
  globalCompositeOperation?: string
  clearRect: (x: number, y: number, width: number, height: number) => void
  fillRect: (x: number, y: number, width: number, height: number) => void
  drawImage: (image: ImgCropperCanvasImage, dx: number, dy: number, dWidth: number, dHeight: number) => void
  save: () => void
  restore: () => void
  translate: (x: number, y: number) => void
  rotate: (angle: number) => void
  scale: (x: number, y: number) => void
  setTransform?: (a: number, b: number, c: number, d: number, e: number, f: number) => void
  resetTransform?: () => void
  /** App 原生端部分实现需要显式提交绘制。 */
  draw?: () => void
}

export interface ImgCropperCanvasContextLike {
  getContext: (type: '2d') => ImgCropper2DContext | null
  createImage?: () => ImgCropperCanvasImage
  toDataURL?: (type?: string) => string
}

interface ImgCropperCanvasUniApi {
  createCanvasContextAsync?: (options: {
    id: string
    component?: unknown
    success?: (context: ImgCropperCanvasContextLike) => void
    fail?: (error: { errMsg?: string } | undefined) => void
    complete?: () => void
  }) => void
  getWindowInfo?: () => { pixelRatio?: number } | undefined
  getDeviceInfo?: () => { devicePixelRatio?: number } | undefined
  getSystemInfoSync?: () => { pixelRatio?: number } | undefined
}

/** 位图尺寸与实际缩放因子快照，供导出校验与错误定位。 */
export interface ImgCropperSurfaceSize {
  pixelWidth: number
  pixelHeight: number
  scaleX: number
  scaleY: number
}

export interface ImgCropperCanvasSurface {
  readonly context: ImgCropper2DContext
  readonly element: ImgCropperCanvasElement
  readonly dpr: number
  readonly disposed: boolean
  /**
   * 设置位图尺寸并重置变换，然后只 scale 一次。
   * `pixelWidth/pixelHeight` 为期望位图尺寸；App 的只读尺寸由布局决定，
   * 这里读回实际值并返回实际缩放因子，避免把期望值当事实。
   */
  prepare: (logicalWidth: number, logicalHeight: number, pixelWidth: number, pixelHeight: number) => ImgCropperSurfaceSize
  /** 创建并加载图片；失败、超时或销毁都会 reject。 */
  loadImage: (src: string) => Promise<ImgCropperCanvasImage>
  dispose: () => void
}

export interface AcquireImgCropperCanvasOptions {
  id: string
  component?: unknown
  /** 等待异步上下文的超时；不回调也算明确失败。 */
  timeout?: number
  /** 组件卸载/关闭/重建后让晚到回调立即失效。 */
  isCancelled?: () => boolean
}

const DEFAULT_TIMEOUT = 1000
const IMAGE_TIMEOUT = 10000

let canvasSequence = 0

/** 模块级自增 + 随机后缀：同毫秒创建的多实例也不会共享 canvas id。 */
export function createImgCropperCanvasId(): string {
  canvasSequence += 1
  const random = Math.random().toString(36).slice(2, 8)
  return `wd-img-cropper-${Date.now().toString(36)}-${canvasSequence}-${random}`
}

/** 读取 DPR，缺失或非法时回退 1；不根据浏览器全局推断原生端能力。 */
export function readImgCropperPixelRatio(): number {
  const api = uni as unknown as ImgCropperCanvasUniApi
  const ratio =
    safely(() => api.getWindowInfo?.()?.pixelRatio) ??
    safely(() => api.getDeviceInfo?.()?.devicePixelRatio) ??
    safely(() => api.getSystemInfoSync?.()?.pixelRatio) ??
    1
  return typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 ? ratio : 1
}

/** 获取画布；无 API、上下文失败、取消或超时都 reject。 */
export function acquireImgCropperCanvas(options: AcquireImgCropperCanvasOptions): Promise<ImgCropperCanvasSurface> {
  const { id, component } = options
  const timeout = options.timeout ?? DEFAULT_TIMEOUT
  const isCancelled = options.isCancelled ?? (() => false)
  const api = uni as unknown as ImgCropperCanvasUniApi

  return new Promise<ImgCropperCanvasSurface>((resolve, reject) => {
    if (typeof api.createCanvasContextAsync !== 'function') {
      reject(new ImgCropperCanvasError('canvas-unavailable', '当前平台没有 uni.createCanvasContextAsync'))
      return
    }

    let settled = false
    const timer = setTimeout(() => {
      finish(new ImgCropperCanvasError('timeout', `获取 Canvas 上下文超时：${id}`))
    }, timeout)
    const finish = (error: ImgCropperCanvasError | null, context?: ImgCropperCanvasContextLike) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      try {
        resolve(createSurface(context as ImgCropperCanvasContextLike, isCancelled))
      } catch (cause) {
        reject(cause instanceof ImgCropperCanvasError ? cause : new ImgCropperCanvasError('context-unavailable', 'Canvas 2D 上下文初始化失败', cause))
      }
    }

    try {
      api.createCanvasContextAsync({
        id,
        component,
        success: (context) => {
          if (isCancelled()) {
            finish(new ImgCropperCanvasError('disposed', 'Canvas 初始化已取消'))
            return
          }
          finish(null, context)
        },
        fail: (error) => {
          finish(new ImgCropperCanvasError('context-unavailable', error?.errMsg || `Canvas 节点未就绪：${id}`, error))
        }
      })
    } catch (cause) {
      finish(new ImgCropperCanvasError('canvas-unavailable', '获取 Canvas 上下文失败', cause))
    }
  })
}

function createSurface(context: ImgCropperCanvasContextLike, isCancelled: () => boolean): ImgCropperCanvasSurface {
  if (!context || typeof context.getContext !== 'function') {
    throw new ImgCropperCanvasError('context-unavailable', 'CanvasContext 无效')
  }
  const drawingContext = context.getContext('2d')
  if (!drawingContext) {
    throw new ImgCropperCanvasError('context-unavailable', '无法获取 Canvas 2D 上下文')
  }
  const element = drawingContext.canvas
  if (!element) {
    throw new ImgCropperCanvasError('context-unavailable', 'Canvas 绘图上下文缺少 canvas 元素')
  }

  let disposed = false
  const pendingImages = new Set<(error: ImgCropperCanvasError) => void>()
  const dpr = readImgCropperPixelRatio()

  const surface: ImgCropperCanvasSurface = {
    context: drawingContext,
    element,
    get dpr() {
      return dpr
    },
    get disposed() {
      return disposed
    },
    prepare(logicalWidth: number, logicalHeight: number, pixelWidth: number, pixelHeight: number) {
      assertActive()
      assertSize(logicalWidth, '逻辑宽度')
      assertSize(logicalHeight, '逻辑高度')
      const wantedWidth = Math.max(1, Math.round(pixelWidth))
      const wantedHeight = Math.max(1, Math.round(pixelHeight))

      // Web/微信可直接设置位图尺寸；App 只读，赋值失败或忽略都保留布局生成的位图。
      safely(() => {
        if (element.width !== wantedWidth) element.width = wantedWidth
      })
      safely(() => {
        if (element.height !== wantedHeight) element.height = wantedHeight
      })

      const actualWidth = toPositive(element.width) ?? wantedWidth
      const actualHeight = toPositive(element.height) ?? wantedHeight
      const scaleX = actualWidth / logicalWidth
      const scaleY = actualHeight / logicalHeight
      // 只用统一缩放：App 的布局取整可能让宽高比例差 1px，非等比缩放会把旋转后的图拉斜。
      // 取较大值保证内容盖满位图，多出的部分在导出时被裁掉，不会留下透明边。
      const factor = Math.max(scaleX, scaleY)

      resetTransform(drawingContext)
      drawingContext.scale(factor, factor)
      return { pixelWidth: actualWidth, pixelHeight: actualHeight, scaleX: factor, scaleY: factor }
    },
    loadImage(src: string) {
      return loadCanvasImage(context, src, IMAGE_TIMEOUT, () => disposed || isCancelled(), pendingImages)
    },
    dispose() {
      if (disposed) return
      disposed = true
      const error = new ImgCropperCanvasError('disposed', 'Canvas 已销毁')
      for (const rejectImage of Array.from(pendingImages)) rejectImage(error)
      pendingImages.clear()
    }
  }

  return surface

  function assertActive() {
    if (disposed || isCancelled()) throw new ImgCropperCanvasError('disposed', 'Canvas 已销毁')
  }
}

function loadCanvasImage(
  context: ImgCropperCanvasContextLike,
  src: string,
  timeout: number,
  isCancelled: () => boolean,
  pendingImages: Set<(error: ImgCropperCanvasError) => void>
): Promise<ImgCropperCanvasImage> {
  if (!src) return Promise.reject(new ImgCropperCanvasError('image-load-failed', '图片地址为空'))
  if (isCancelled()) return Promise.reject(new ImgCropperCanvasError('disposed', 'Canvas 已销毁'))
  let image: ImgCropperCanvasImage | null = null
  try {
    image = typeof context.createImage === 'function' ? context.createImage() : null
  } catch (cause) {
    return Promise.reject(new ImgCropperCanvasError('image-load-failed', '当前平台无法创建 Canvas 图片对象', cause))
  }
  if (!image) {
    return Promise.reject(new ImgCropperCanvasError('image-load-failed', '当前平台缺少 CanvasContext.createImage'))
  }

  return new Promise<ImgCropperCanvasImage>((resolve, reject) => {
    let settled = false
    const finish = (error: ImgCropperCanvasError | null) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      pendingImages.delete(fail)
      image!.onload = null
      image!.onerror = null
      if (error) reject(error)
      else resolve(image as ImgCropperCanvasImage)
    }
    const fail = (error: ImgCropperCanvasError) => finish(error)
    const timer = setTimeout(() => {
      finish(new ImgCropperCanvasError('image-load-failed', `图片加载超时：${src}`))
    }, timeout)
    pendingImages.add(fail)

    image!.onload = () => {
      if (isCancelled()) {
        finish(new ImgCropperCanvasError('disposed', 'Canvas 已销毁'))
        return
      }
      finish(null)
    }
    image!.onerror = (cause) => {
      finish(new ImgCropperCanvasError('image-load-failed', `图片加载失败：${src}`, cause))
    }
    try {
      // Web 下网络图片需要匿名跨域，否则 toDataURL 会被判定 tainted。
      if (typeof image!.crossOrigin === 'string') image!.crossOrigin = 'anonymous'
      image!.src = src
    } catch (cause) {
      finish(new ImgCropperCanvasError('image-load-failed', `图片加载失败：${src}`, cause))
    }
  })
}

/** 重设变换：优先 setTransform，缺失时用 resetTransform，保证每次绘制只有一次 scale。 */
function resetTransform(context: ImgCropper2DContext) {
  if (typeof context.setTransform === 'function') context.setTransform(1, 0, 0, 1, 0, 0)
  else if (typeof context.resetTransform === 'function') context.resetTransform()
}

function assertSize(value: number, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new ImgCropperCanvasError('context-unavailable', `无效的${label}：${String(value)}`)
  }
}

function toPositive(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function safely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}
