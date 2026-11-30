import { CanvasAdapterError, getCanvasPixelRatio, readPngSize, type CanvasElementLike } from '../../adapters/canvas'
import type { BarCodeCanvas2D } from './barCodeRender'

/**
 * BarCode 专用 Canvas 适配（局部实现，非公共适配器）。
 *
 * 现有公共 `createCanvasSurface` 只接受正方形 `size`，而条形码的显示尺寸是
 * `width x height`；这里在组件目录内补出非正方形的位图尺寸与导出校验，
 * 待 Codex 依据三端证据决定是否抽取为公共能力。
 *
 * 只依赖 uni-app x 的 `uni.createCanvasContextAsync` + W3C 2D 语义：
 * - 位图尺寸 = ceil(逻辑尺寸 * DPR)，显示尺寸仍为逻辑尺寸；
 * - 导出前校验 PNG 签名与 IHDR 像素尺寸，裁剪/半张图直接失败。
 */

export type BarCodeCanvas2DLike = BarCodeCanvas2D & {
  draw?: () => void
  canvas: CanvasElementLike
  scale: (x: number, y: number) => void
  setTransform?: (a: number, b: number, c: number, d: number, e: number, f: number) => void
  resetTransform?: () => void
}

export interface BarCodeCanvasContextLike {
  getContext: (type: '2d') => BarCodeCanvas2DLike | null
  toDataURL?: () => string
}

export interface BarCodeSurfaceOptions {
  id: string
  component?: unknown
  width: number
  height: number
  /** 组件卸载或重建后让晚到回调立即失效。 */
  isCancelled?: () => boolean
  timeout?: number
}

export interface BarCodeSurface {
  readonly context: BarCodeCanvas2DLike
  readonly canvas: CanvasElementLike
  readonly dpr: number
  readonly pixelWidth: number
  readonly pixelHeight: number
  readonly disposed: boolean
  /** 按逻辑尺寸重建位图并应用 DPR 变换。 */
  prepare: (width: number, height: number) => void
  /** 导出完整画布 PNG，并校验像素尺寸等于当前位图。 */
  exportPng: (expectedWidth: number, expectedHeight: number) => Promise<string>
  dispose: () => void
}

interface BarCodeCanvasUniApi {
  createCanvasContextAsync?: (options: {
    id: string
    component?: unknown
    success?: (context: BarCodeCanvasContextLike) => void
    fail?: (error: { errMsg?: string } | undefined) => void
    complete?: () => void
  }) => void
}

declare const uni: BarCodeCanvasUniApi

/** Web 静态引用使按需构建保留 Canvas API。 */
function getBarCodeCanvasUniApi(): BarCodeCanvasUniApi {
  // #ifdef WEB
  return { createCanvasContextAsync: uni.createCanvasContextAsync }
  // #endif
  // #ifndef WEB
  return uni as unknown as BarCodeCanvasUniApi
  // #endif
}

const DEFAULT_TIMEOUT = 1000

/** 创建非正方形画布；节点缺失、上下文失败或超时都 reject，不返回空实现。 */
export function createBarCodeSurface(options: BarCodeSurfaceOptions): Promise<BarCodeSurface> {
  const { id, component, width, height } = options
  const timeout = options.timeout ?? DEFAULT_TIMEOUT
  const isCancelled = options.isCancelled ?? (() => false)

  return new Promise<BarCodeSurface>((resolve, reject) => {
    try {
      assertSize(width, height)
    } catch (error) {
      reject(error)
      return
    }
    const api = getBarCodeCanvasUniApi()
    if (typeof api.createCanvasContextAsync !== 'function') {
      reject(new CanvasAdapterError('context-unavailable', '当前平台没有 uni.createCanvasContextAsync'))
      return
    }

    let settled = false
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      finish(new CanvasAdapterError('timeout', `获取 Canvas 节点超时：${id}`))
    }, timeout)

    const finish = (error: CanvasAdapterError | null, context?: BarCodeCanvasContextLike) => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      if (isCancelled()) {
        reject(new CanvasAdapterError('disposed', 'Canvas 初始化已取消'))
        return
      }
      try {
        resolve(createSurfaceFromContext(context as BarCodeCanvasContextLike, width, height, isCancelled))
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

function createSurfaceFromContext(context: BarCodeCanvasContextLike, width: number, height: number, isCancelled: () => boolean): BarCodeSurface {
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
  let pixelWidth = 0
  let pixelHeight = 0

  const assertUsable = () => {
    if (disposed || isCancelled()) {
      throw new CanvasAdapterError('disposed', 'Canvas 已销毁')
    }
  }

  const surface: BarCodeSurface = {
    context: drawingContext,
    canvas,
    dpr,
    get disposed() {
      return disposed
    },
    get pixelWidth() {
      return pixelWidth
    },
    get pixelHeight() {
      return pixelHeight
    },
    prepare(nextWidth: number, nextHeight: number) {
      assertUsable()
      assertSize(nextWidth, nextHeight)
      pixelWidth = Math.max(1, Math.ceil(nextWidth * dpr))
      pixelHeight = Math.max(1, Math.ceil(nextHeight * dpr))
      // App 的类型声明把 canvas.width/height 标为只读；真实平台拒绝赋值时由导出
      // 尺寸校验暴露差异，不静默返回错误尺寸。
      safely(() => {
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth
      })
      safely(() => {
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight
      })
      if (typeof drawingContext.setTransform === 'function') {
        drawingContext.setTransform(1, 0, 0, 1, 0, 0)
      } else if (typeof drawingContext.resetTransform === 'function') {
        drawingContext.resetTransform()
      }
      drawingContext.scale(dpr, dpr)
    },
    async exportPng(expectedWidth: number, expectedHeight: number) {
      assertUsable()
      if (typeof context.toDataURL !== 'function') {
        throw new CanvasAdapterError('export-failed', '当前平台没有 CanvasContext.toDataURL')
      }
      let dataUrl = ''
      try {
        dataUrl = context.toDataURL()
      } catch (cause) {
        throw new CanvasAdapterError('export-failed', 'Canvas 导出失败', cause)
      }
      if (typeof dataUrl !== 'string' || dataUrl.trim().length === 0) {
        throw new CanvasAdapterError('export-empty', 'Canvas 导出返回空结果')
      }
      const normalized = dataUrl.trim()
      const pngSize = readPngSize(normalized)
      if (!pngSize) {
        throw new CanvasAdapterError('export-invalid', 'Canvas 导出的 PNG 数据不完整')
      }
      const expectedW = Math.max(1, Math.round(expectedWidth))
      const expectedH = Math.max(1, Math.round(expectedHeight))
      if (pngSize.width !== expectedW || pngSize.height !== expectedH) {
        throw new CanvasAdapterError('export-size-mismatch', `导出尺寸 ${pngSize.width}x${pngSize.height} 与期望 ${expectedW}x${expectedH} 不一致`)
      }
      return normalized
    },
    dispose() {
      disposed = true
    }
  }

  surface.prepare(width, height)
  return surface
}

function assertSize(width: number, height: number) {
  if (typeof width !== 'number' || !Number.isFinite(width) || width <= 0 || typeof height !== 'number' || !Number.isFinite(height) || height <= 0) {
    throw new CanvasAdapterError('invalid-size', `无效的条形码画布尺寸：${String(width)}x${String(height)}`)
  }
}

function safely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}
