import type { Circle2DContext, CircleGradientLike } from './draw'

/**
 * wd-circle 的局部 Canvas 适配。
 *
 * 只服务本组件，不改公共 `adapters/canvas` 底座，也不引入旧 `common/canvasHelper`：
 * - uni-app x 的 canvas 走 W3C 2D 语义，上下文用 `uni.createCanvasContextAsync({ id, component })` 获取；
 * - `CanvasContext.getContext('2d')` 在 App / Web / 微信公开可用（x 4.25 / 4.25 / 4.41）；
 * - 旧版 `canvas-id` + `createCanvasContext` 属于旧小程序规范，不作为 x 主路径；
 * - 新版规范要求调用方自行处理高清屏，因此这里统一设置像素尺寸、重置变换并只 scale 一次。
 *
 * 初始化失败、超时、取消都会明确 reject，组件据此结束等待，不留下永久 pending 的 Promise。
 */

export type CircleCanvasErrorCode = 'invalid-size' | 'canvas-unavailable' | 'context-unavailable' | 'timeout' | 'disposed'

export class CircleCanvasError extends Error {
  readonly code: CircleCanvasErrorCode
  readonly cause?: unknown

  constructor(code: CircleCanvasErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'CircleCanvasError'
    this.code = code
    this.cause = cause
  }
}

export interface CircleCanvasElement {
  width: number
  height: number
}

export interface CircleSurfaceContext extends Circle2DContext {
  readonly canvas: CircleCanvasElement
  scale(x: number, y: number): void
  setTransform?: (a: number, b: number, c: number, d: number, e: number, f: number) => void
  resetTransform?: () => void
}

interface CircleCanvasContextLike {
  getContext: (type: '2d') => CircleSurfaceContext | null
}

interface CircleCanvasUniApi {
  createCanvasContextAsync?: (options: {
    id: string
    component?: unknown
    success?: (context: CircleCanvasContextLike) => void
    fail?: (error: { errMsg?: string } | undefined) => void
  }) => void
  getWindowInfo?: () => { pixelRatio?: number } | undefined
  getDeviceInfo?: () => { devicePixelRatio?: number } | undefined
  getSystemInfoSync?: () => { pixelRatio?: number } | undefined
}

export interface AcquireCircleCanvasOptions {
  id: string
  component?: unknown
  /** 等待异步上下文的超时；不回调也按失败结束。 */
  timeout?: number
  /** 组件卸载或重建后让晚到回调立即失效。 */
  isCancelled?: () => boolean
}

export interface CircleCanvas {
  readonly context: CircleSurfaceContext
  readonly element: CircleCanvasElement
  readonly dpr: number
  readonly disposed: boolean
  /**
   * 按逻辑尺寸与 DPR 重设位图，重置变换后只 scale 一次；返回实际写入的像素边长。
   * 每次重绘前调用，避免多次 scale 叠加。
   */
  prepare(size: number, dpr?: number): number
  dispose(): void
}

let circleCanvasSequence = 0

/** 模块级自增 + 随机后缀：同毫秒创建的多实例也不会共享 canvas id。 */
export function createCircleCanvasId(): string {
  circleCanvasSequence += 1
  const random = Math.random().toString(36).slice(2, 8)
  return `wd-circle-${Date.now().toString(36)}-${circleCanvasSequence}-${random}`
}

/** 读取 DPR，缺失或非法时回退 1；不根据浏览器全局推断原生端能力。 */
export function readCirclePixelRatio(): number {
  const api = uni as unknown as CircleCanvasUniApi
  const ratio =
    safely(() => api.getWindowInfo?.()?.pixelRatio) ??
    safely(() => api.getDeviceInfo?.()?.devicePixelRatio) ??
    safely(() => api.getSystemInfoSync?.()?.pixelRatio) ??
    1
  return typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 ? ratio : 1
}

/** 获取画布；节点缺失、上下文失败、无 API 或超时都 reject。 */
export function acquireCircleCanvas(options: AcquireCircleCanvasOptions): Promise<CircleCanvas> {
  const { id, component } = options
  const timeout = options.timeout ?? 1000
  const isCancelled = options.isCancelled ?? (() => false)
  const api = uni as unknown as CircleCanvasUniApi

  return new Promise<CircleCanvas>((resolve, reject) => {
    if (typeof api.createCanvasContextAsync !== 'function') {
      reject(new CircleCanvasError('canvas-unavailable', '当前平台没有 uni.createCanvasContextAsync'))
      return
    }

    let settled = false
    const timer = setTimeout(() => {
      finish(new CircleCanvasError('timeout', `获取 Canvas 上下文超时：${id}`))
    }, timeout)
    const finish = (error: CircleCanvasError | null, context?: CircleCanvasContextLike) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      try {
        resolve(createCanvasFromContext(context as CircleCanvasContextLike, isCancelled))
      } catch (cause) {
        reject(cause instanceof CircleCanvasError ? cause : new CircleCanvasError('context-unavailable', 'Canvas 2D 上下文初始化失败', cause))
      }
    }

    try {
      api.createCanvasContextAsync({
        id,
        component,
        success: (context) => {
          if (isCancelled()) {
            finish(new CircleCanvasError('disposed', 'Canvas 初始化已取消'))
            return
          }
          finish(null, context)
        },
        fail: (error) => {
          finish(new CircleCanvasError('context-unavailable', error?.errMsg || `Canvas 节点未就绪：${id}`, error))
        }
      })
    } catch (cause) {
      finish(new CircleCanvasError('canvas-unavailable', '获取 Canvas 上下文失败', cause))
    }
  })
}

function createCanvasFromContext(context: CircleCanvasContextLike, isCancelled: () => boolean): CircleCanvas {
  if (!context || typeof context.getContext !== 'function') {
    throw new CircleCanvasError('context-unavailable', 'CanvasContext 无效')
  }
  const drawingContext = context.getContext('2d')
  if (!drawingContext) {
    throw new CircleCanvasError('context-unavailable', '无法获取 Canvas 2D 上下文')
  }
  const element = drawingContext.canvas
  if (!element) {
    throw new CircleCanvasError('context-unavailable', 'Canvas 绘图上下文缺少 canvas 元素')
  }

  let disposed = false
  let currentDpr = readCirclePixelRatio()
  let appliedScale = 1
  const canvas: CircleCanvas = {
    context: drawingContext,
    element,
    get dpr() {
      return currentDpr
    },
    get disposed() {
      return disposed
    },
    prepare(size: number, dpr?: number) {
      if (disposed || isCancelled()) throw new CircleCanvasError('disposed', 'Canvas 已销毁')
      if (!Number.isFinite(size) || size <= 0) throw new CircleCanvasError('invalid-size', 'Canvas 尺寸必须是正数')
      const previousWidth = element.width
      const previousHeight = element.height
      const nextDpr = typeof dpr === 'number' && Number.isFinite(dpr) && dpr > 0 ? dpr : currentDpr
      currentDpr = nextDpr
      const pixelSize = Math.max(1, Math.round(size * nextDpr))
      // App 类型声明把 width/height 标为只读；真实平台拒绝赋值时保留上下文能力，
      // 由目标端视觉验收暴露差异，而不是在此静默改换绘制坐标系。
      safely(() => {
        if (element.width !== pixelSize) element.width = pixelSize
      })
      safely(() => {
        if (element.height !== pixelSize) element.height = pixelSize
      })
      const resized = element.width !== previousWidth || element.height !== previousHeight
      const reset = resetTransform(drawingContext)
      if (resized || reset) appliedScale = 1
      const factor = nextDpr / appliedScale
      drawingContext.scale(factor, factor)
      appliedScale = nextDpr
      return element.width
    },
    dispose() {
      disposed = true
    }
  }
  return canvas
}

/** 重设变换；优先 setTransform，缺失时用 resetTransform，保证每次绘制只有一次 scale。 */
function resetTransform(context: CircleSurfaceContext): boolean {
  if (typeof context.setTransform === 'function') context.setTransform(1, 0, 0, 1, 0, 0)
  else if (typeof context.resetTransform === 'function') context.resetTransform()
  else return false
  return true
}

function safely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}

/** 供渐变桩与真实上下文共用的类型导出，避免测试重复声明。 */
export type CircleCanvasGradient = CircleGradientLike
