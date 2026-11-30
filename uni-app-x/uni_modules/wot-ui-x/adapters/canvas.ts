/**
 * Canvas 最小适配原型。
 *
 * 只暴露 QRCode 首交付需要的能力：获取节点/上下文、DPR 与逻辑尺寸、
 * 图片加载、PNG 导出、销毁。正式支持矩阵和全库公共接口仍由主任务收敛，
 * 本文件不把旧版 `canvas-id` + `createCanvasContext` 当作 App Vapor 公共能力。
 *
 * 依据 HBuilder V Alpha 5.33.2026102115-alpha 的 uni-app x 类型与官方文档：
 * - canvas 组件是 W3C 2D 语义，需要调用方手动处理高清屏；
 * - `uni.createCanvasContextAsync({ id, component })` 返回 CanvasContext；
 * - App/Web/微信支持 `CanvasContext.getContext('2d')`、`createImage()`、
 *   `toDataURL()`；旧版 `canvasToTempFilePath` 不作为跨端导出主路径。
 */

export type CanvasErrorCode =
  | 'invalid-size'
  | 'canvas-node-not-found'
  | 'context-unavailable'
  | 'image-load-failed'
  | 'export-failed'
  | 'export-empty'
  | 'export-invalid'
  | 'export-size-mismatch'
  | 'export-unsupported'
  | 'export-write-failed'
  | 'export-file-missing'
  | 'export-file-empty'
  | 'export-file-invalid'
  | 'export-temp-file-failed'
  | 'export-cancelled'
  | 'timeout'
  | 'disposed'

/** 适配器统一错误：调用方据此决定 emit error 或 reject，不返回假成功。 */
export class CanvasAdapterError extends Error {
  readonly code: CanvasErrorCode
  readonly cause?: unknown

  constructor(code: CanvasErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'CanvasAdapterError'
    this.code = code
    this.cause = cause
  }
}

export interface CanvasElementLike {
  width: number
  height: number
  offsetWidth?: number
  offsetHeight?: number
}

export interface CanvasImageLike {
  src: string
  onload: (() => void) | null
  onerror: ((error?: unknown) => void) | null
  crossOrigin?: string
  width?: number
  height?: number
}

export interface Canvas2DLike {
  canvas: CanvasElementLike
  fillStyle: string
  clearRect: (x: number, y: number, width: number, height: number) => void
  fillRect: (x: number, y: number, width: number, height: number) => void
  drawImage: (image: CanvasImageLike, x: number, y: number, width: number, height: number) => void
  scale: (x: number, y: number) => void
  setTransform?: (a: number, b: number, c: number, d: number, e: number, f: number) => void
  resetTransform?: () => void
}

export interface CanvasContextLike {
  getContext: (type: '2d') => Canvas2DLike | null
  createImage?: () => CanvasImageLike
  toDataURL?: (type?: string) => string
}

export interface CanvasSurfaceOptions {
  id: string
  component?: unknown
  size: number
  /** 等待异步上下文的超时；不回调也算明确失败。 */
  timeout?: number
  /** 组件卸载或重建后让晚到回调立即失效。 */
  isCancelled?: () => boolean
}

export interface CanvasSurface {
  readonly context: Canvas2DLike
  readonly canvas: CanvasElementLike
  readonly dpr: number
  readonly disposed: boolean
  /** 设置逻辑尺寸与 DPR 像素尺寸，并重置变换后按 DPR 缩放。 */
  prepare: (size: number) => void
  /** 创建并加载图片；失败、超时或销毁都会 reject。 */
  loadImage: (src: string) => Promise<CanvasImageLike>
  /** 导出当前画布为 PNG data URL，并校验类型与像素尺寸。 */
  exportPng: (expectedPixelSize: number) => Promise<string>
  dispose: () => void
}

interface CanvasUniApi {
  createCanvasContextAsync?: (options: {
    id: string
    component?: unknown
    success?: (context: CanvasContextLike) => void
    fail?: (error: { errMsg?: string } | undefined) => void
    complete?: () => void
  }) => void
  getWindowInfo?: () => { pixelRatio?: number } | undefined
  getDeviceInfo?: () => { devicePixelRatio?: number } | undefined
  getSystemInfoSync?: () => { pixelRatio?: number } | undefined
}

declare const uni: CanvasUniApi

/** Web 构建需要静态可见的 uni API 引用，避免别名访问被摇树裁剪。 */
function getCanvasUniApi(): CanvasUniApi {
  // #ifdef WEB
  return {
    createCanvasContextAsync: uni.createCanvasContextAsync,
    getWindowInfo: uni.getWindowInfo,
    getDeviceInfo: uni.getDeviceInfo,
    getSystemInfoSync: uni.getSystemInfoSync
  } as unknown as CanvasUniApi
  // #endif
  // #ifndef WEB
  return uni as unknown as CanvasUniApi
  // #endif
}

const DEFAULT_TIMEOUT = 1000
const IMAGE_TIMEOUT = 10000

/** 读取 DPR，异常或非正数回退到 1；不根据浏览器全局推断原生端能力。 */
export function getCanvasPixelRatio(): number {
  const api = getCanvasUniApi()
  const ratio =
    safely(() => api.getWindowInfo?.()?.pixelRatio) ??
    safely(() => api.getDeviceInfo?.()?.devicePixelRatio) ??
    safely(() => api.getSystemInfoSync?.()?.pixelRatio) ??
    1
  return typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 ? ratio : 1
}

/** 创建画布适配器；尺寸非法、节点缺失、上下文失败或超时都 reject。 */
export function createCanvasSurface(options: CanvasSurfaceOptions): Promise<CanvasSurface> {
  const { id, component, size } = options
  const timeout = options.timeout ?? DEFAULT_TIMEOUT
  const isCancelled = options.isCancelled ?? (() => false)

  return new Promise<CanvasSurface>((resolve, reject) => {
    try {
      assertSize(size)
    } catch (error) {
      reject(error)
      return
    }
    const api = getCanvasUniApi()
    if (typeof api.createCanvasContextAsync !== 'function') {
      reject(new CanvasAdapterError('context-unavailable', '当前平台没有 uni.createCanvasContextAsync'))
      return
    }

    let settled = false
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      finish(new CanvasAdapterError('timeout', `获取 Canvas 节点超时：${id}`))
    }, timeout)
    const finish = (error: CanvasAdapterError | null, context?: CanvasContextLike) => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      try {
        resolve(createSurfaceFromContext(context as CanvasContextLike, size, isCancelled))
      } catch (cause) {
        reject(cause instanceof CanvasAdapterError ? cause : new CanvasAdapterError('context-unavailable', 'Canvas 上下文初始化失败', cause))
      }
    }

    try {
      api.createCanvasContextAsync({
        id,
        component,
        success: (context) => {
          if (isCancelled()) {
            finish(new CanvasAdapterError('disposed', 'Canvas 初始化已取消'))
            return
          }
          finish(null, context)
        },
        fail: (error) => {
          finish(new CanvasAdapterError('canvas-node-not-found', error?.errMsg || `Canvas 节点未就绪：${id}`, error))
        }
      })
    } catch (cause) {
      finish(new CanvasAdapterError('context-unavailable', '获取 Canvas 上下文失败', cause))
    }
  })
}

// #ifdef MP-ALIPAY
interface AlipayLayoutQuery {
  select: (selector: string) => AlipayLayoutQuery
  fields: (options: { size: boolean; node: boolean }) => AlipayLayoutQuery
  exec: (
    callback: (
      results: Array<{
        width: number
        height: number
        node?: { requestAnimationFrame?: (callback: () => void) => number }
      }>
    ) => void
  ) => void
}

declare const my: { createSelectorQuery: () => AlipayLayoutQuery }

/** 等视图层确认新布局并进入下一画布帧，避免稍后提交的原生 resize 清空刚绘制的码。 */
export function waitForAlipayCanvasLayout(id: string, size: number, isCurrent: () => boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    let finished = false
    let retry: ReturnType<typeof setTimeout>
    const finish = (error?: unknown) => {
      if (finished) return
      finished = true
      clearTimeout(timeout)
      clearTimeout(retry)
      if (error) reject(error)
      else resolve()
    }
    const timeout = setTimeout(() => {
      finish(isCurrent() ? new CanvasAdapterError('timeout', `支付宝画布布局未就绪：${id}，期望 ${size}px`) : undefined)
    }, DEFAULT_TIMEOUT)
    function measure() {
      if (finished || !isCurrent()) return finish()
      try {
        my.createSelectorQuery()
          .select(`#${id}`)
          .fields({ size: true, node: true })
          .exec((results) => {
            if (finished || !isCurrent()) return finish()
            const rect = results?.[0]
            if (!rect || Math.abs(rect.width - size) > 0.5 || Math.abs(rect.height - size) > 0.5 || !rect.node) {
              retry = setTimeout(measure, 16)
              return
            }
            if (typeof rect.node.requestAnimationFrame === 'function') rect.node.requestAnimationFrame(() => finish())
            else retry = setTimeout(() => finish(), 16)
          })
      } catch (error) {
        finish(error)
      }
    }
    measure()
  })
}
// #endif

/** 解析 PNG data URL 的像素尺寸；格式不合法返回 null。 */
export function readPngSize(dataUrl: string): { width: number; height: number } | null {
  const base64 = getPngBase64(dataUrl)
  return base64 ? readPngBase64Size(base64) : null
}

/** 从 data URL 中取出 base64 正文；不是 PNG data URL 时返回 null。 */
export function getPngBase64(dataUrl: string): string | null {
  if (typeof dataUrl !== 'string') return null
  const match = dataUrl.trim().match(/^data:image\/png(?:;charset=[^;,]+)?;base64,([A-Za-z0-9+/=\s]+)$/i)
  if (!match) return null
  const base64 = match[1].replace(/\s/g, '')
  return base64.length > 0 ? base64 : null
}

/** 解析已有 base64 正文的 PNG 签名、IHDR 与像素尺寸；不合法返回 null。 */
export function readPngBase64Size(base64: string): { width: number; height: number } | null {
  const bytes = decodeBase64(base64)
  if (!bytes || bytes.length < 24) return null
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]
  for (let index = 0; index < signature.length; index++) {
    if (bytes[index] !== signature[index]) return null
  }
  if (bytes[12] !== 73 || bytes[13] !== 72 || bytes[14] !== 68 || bytes[15] !== 82) return null
  return {
    width: readUint32(bytes, 16),
    height: readUint32(bytes, 20)
  }
}

/** base64 正文对应的字节数；用于写盘前后的空文件/截断校验。 */
export function getBase64ByteLength(base64: string): number {
  const clean = normalizeBase64(base64)
  if (!clean || clean.length % 4 === 1) return 0
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0
  return Math.floor((clean.length * 3) / 4) - padding
}

/** 把字节编码为 base64；不依赖 atob/btoa，App 原生运行时可用。 */
export function encodeBase64(bytes: Uint8Array): string {
  let output = ''
  let index = 0
  for (; index + 2 < bytes.length; index += 3) {
    const value = (bytes[index] << 16) | (bytes[index + 1] << 8) | bytes[index + 2]
    output += BASE64_ALPHABET[(value >> 18) & 0x3f]
    output += BASE64_ALPHABET[(value >> 12) & 0x3f]
    output += BASE64_ALPHABET[(value >> 6) & 0x3f]
    output += BASE64_ALPHABET[value & 0x3f]
  }
  if (index < bytes.length) {
    const value = (bytes[index] << 16) | ((bytes[index + 1] ?? 0) << 8)
    output += BASE64_ALPHABET[(value >> 18) & 0x3f]
    output += BASE64_ALPHABET[(value >> 12) & 0x3f]
    output += index + 1 < bytes.length ? BASE64_ALPHABET[(value >> 6) & 0x3f] : '='
    output += '='
  }
  return output
}

/** 去掉空白和尾部 padding，便于比较平台回读结果。 */
export function normalizeBase64(base64: string): string {
  return base64.replace(/\s/g, '').replace(/=+$/, '')
}

function createSurfaceFromContext(context: CanvasContextLike, size: number, isCancelled: () => boolean): CanvasSurface {
  if (!context || typeof context.getContext !== 'function') {
    throw new CanvasAdapterError('context-unavailable', 'CanvasContext 无效')
  }
  const drawingContext = context.getContext('2d')
  if (!drawingContext) {
    throw new CanvasAdapterError('context-unavailable', '无法获取 Canvas 2D 上下文')
  }
  const canvas = drawingContext.canvas
  if (!canvas) {
    throw new CanvasAdapterError('context-unavailable', 'Canvas 绘图上下文缺少 canvas 元素')
  }

  const dpr = getCanvasPixelRatio()
  let disposed = false
  const pendingImages = new Set<(error: CanvasAdapterError) => void>()
  const surface: CanvasSurface = {
    context: drawingContext,
    canvas,
    dpr,
    get disposed() {
      return disposed
    },
    prepare(nextSize: number) {
      assertUsable()
      assertSize(nextSize)
      applyPixelSize(drawingContext, nextSize, dpr)
    },
    loadImage(src: string) {
      return loadCanvasImage(context, src, IMAGE_TIMEOUT, () => disposed || isCancelled(), pendingImages)
    },
    async exportPng(expectedPixelSize: number) {
      assertUsable()
      if (!context.toDataURL) {
        throw new CanvasAdapterError('export-failed', '当前平台没有 CanvasContext.toDataURL')
      }
      let dataUrl = ''
      try {
        dataUrl = context.toDataURL('image/png')
      } catch (cause) {
        throw new CanvasAdapterError('export-failed', 'Canvas 导出失败', cause)
      }
      if (typeof dataUrl !== 'string' || dataUrl.trim().length === 0) {
        throw new CanvasAdapterError('export-empty', 'Canvas 导出返回空结果')
      }
      const normalized = dataUrl.trim()
      if (!getPngBase64(normalized)) {
        throw new CanvasAdapterError('export-invalid', 'Canvas 导出结果不是 PNG data URL')
      }
      const pngSize = readPngSize(normalized)
      if (!pngSize) {
        throw new CanvasAdapterError('export-invalid', 'Canvas 导出的 PNG 数据不完整')
      }
      const expected = Math.max(1, Math.round(expectedPixelSize))
      if (pngSize.width !== expected || pngSize.height !== expected) {
        throw new CanvasAdapterError('export-size-mismatch', `导出尺寸 ${pngSize.width}x${pngSize.height} 与期望 ${expected}x${expected} 不一致`)
      }
      return normalized
    },
    dispose() {
      if (disposed) return
      disposed = true
      const error = new CanvasAdapterError('disposed', 'Canvas 已销毁')
      for (const rejectImage of Array.from(pendingImages)) rejectImage(error)
      pendingImages.clear()
    }
  }

  surface.prepare(size)
  return surface

  function assertUsable() {
    if (disposed || isCancelled()) {
      throw new CanvasAdapterError('disposed', 'Canvas 已销毁')
    }
  }
}

function applyPixelSize(context: Canvas2DLike, size: number, dpr: number) {
  const pixelSize = Math.max(1, Math.round(size * dpr))
  const canvas = context.canvas
  // App 的类型声明把 width/height 标为只读；真实平台若拒绝赋值要保留上下文能力，
  // 由导出尺寸校验明确暴露差异，而不是静默返回错误尺寸。
  safely(() => {
    if (canvas.width !== pixelSize) canvas.width = pixelSize
  })
  safely(() => {
    if (canvas.height !== pixelSize) canvas.height = pixelSize
  })
  if (typeof context.setTransform === 'function') {
    context.setTransform(1, 0, 0, 1, 0, 0)
  } else if (typeof context.resetTransform === 'function') {
    context.resetTransform()
  }
  context.scale(dpr, dpr)
}

function loadCanvasImage(
  context: CanvasContextLike,
  src: string,
  timeout: number,
  isCancelled: () => boolean,
  pendingImages: Set<(error: CanvasAdapterError) => void>
): Promise<CanvasImageLike> {
  if (!src) {
    return Promise.reject(new CanvasAdapterError('image-load-failed', '图片地址为空'))
  }
  if (isCancelled()) {
    return Promise.reject(new CanvasAdapterError('disposed', 'Canvas 已销毁'))
  }
  let image: CanvasImageLike | null = null
  try {
    image = typeof context.createImage === 'function' ? context.createImage() : null
  } catch (cause) {
    return Promise.reject(new CanvasAdapterError('image-load-failed', '当前平台无法创建 Canvas 图片对象', cause))
  }
  if (!image) {
    return Promise.reject(new CanvasAdapterError('image-load-failed', '当前平台缺少 CanvasContext.createImage'))
  }

  return new Promise<CanvasImageLike>((resolve, reject) => {
    let settled = false
    const finish = (error: CanvasAdapterError | null) => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      pendingImages.delete(fail)
      image!.onload = null
      image!.onerror = null
      if (error) reject(error)
      else resolve(image as CanvasImageLike)
    }
    const fail = (error: CanvasAdapterError) => finish(error)
    const timer = setTimeout(() => {
      finish(new CanvasAdapterError('image-load-failed', `图片加载超时：${src}`))
    }, timeout)
    pendingImages.add(fail)

    image!.onload = () => {
      if (isCancelled()) {
        finish(new CanvasAdapterError('disposed', 'Canvas 已销毁'))
        return
      }
      finish(null)
    }
    image!.onerror = (cause) => {
      finish(new CanvasAdapterError('image-load-failed', `图片加载失败：${src}`, cause))
    }
    try {
      if (typeof image!.crossOrigin === 'string') image!.crossOrigin = 'anonymous'
      image!.src = src
    } catch (cause) {
      finish(new CanvasAdapterError('image-load-failed', `图片加载失败：${src}`, cause))
    }
  })
}

function assertSize(size: number) {
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) {
    throw new CanvasAdapterError('invalid-size', `无效的二维码尺寸：${String(size)}`)
  }
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) >>> 0) + (bytes[offset + 1] << 16) + (bytes[offset + 2] << 8) + bytes[offset + 3]
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const BASE64_LOOKUP: Record<string, number> = {}
for (let index = 0; index < BASE64_ALPHABET.length; index++) {
  BASE64_LOOKUP[BASE64_ALPHABET[index]] = index
}

/** 不依赖 atob，App 原生运行时同样可用。 */
function decodeBase64(value: string): Uint8Array | null {
  const clean = value.replace(/=+$/, '')
  // #ifdef APP-HARMONY
  {
    // 与原解析器保留相同的尾部 padding、长度余数和全串字符规则；非法尾部同样拒绝。
    if (clean.length < 32 || clean.length % 4 === 1 || !/^[A-Za-z0-9+/]+$/.test(clean)) return null
    const bytes = new Uint8Array(24)
    let buffer = 0
    let bits = 0
    let offset = 0
    for (let index = 0; index < 32; index++) {
      const code = BASE64_LOOKUP[clean[index]]
      buffer = (buffer << 6) | code
      bits += 6
      if (bits >= 8) {
        bits -= 8
        bytes[offset++] = (buffer >> bits) & 0xff
        buffer &= (1 << bits) - 1
      }
    }
    return bytes
  }
  // #endif
  // #ifndef APP-HARMONY
  if (clean.length === 0 || clean.length % 4 === 1) return null
  const outputLength = Math.floor((clean.length * 3) / 4)
  const bytes = new Uint8Array(outputLength)
  let buffer = 0
  let bits = 0
  let offset = 0
  for (let index = 0; index < clean.length; index++) {
    const code = BASE64_LOOKUP[clean[index]]
    if (code === undefined) return null
    buffer = (buffer << 6) | code
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes[offset++] = (buffer >> bits) & 0xff
      buffer &= (1 << bits) - 1
    }
  }
  return offset === outputLength ? bytes : bytes.slice(0, offset)
  // #endif
}

function safely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}
