/**
 * wd-watermark 的尺寸读取。
 *
 * 使用公开 `uni.createSelectorQuery().in(scope).select('#id').boundingClientRect()`：
 * App/Web/微信都返回 border box 的 width/height。没有该能力、查询异常、
 * 结果为空或非有限值时一律回调 null，由组件决定重试或保持透明；
 * 不用 0 冒充失败，也不做永久高频轮询。
 */

export interface WatermarkRect {
  width: number
  height: number
}

interface WatermarkQueryNode {
  boundingClientRect: () => WatermarkQuery
}

interface WatermarkQuery {
  in: (scope: unknown) => WatermarkQuery
  select: (selector: string) => WatermarkQueryNode
  exec: (callback: (rects: unknown) => void) => void
}

interface WatermarkMeasureUniApi {
  createSelectorQuery?: () => WatermarkQuery
  getWindowInfo?: () => { windowWidth?: number; windowHeight?: number } | undefined
  getSystemInfoSync?: () => { windowWidth?: number; windowHeight?: number; screenWidth?: number; screenHeight?: number } | undefined
}

declare const uni: WatermarkMeasureUniApi

const QUERY_TIMEOUT = 500

/** 单次查询根节点矩形；失败/超时返回 null，不抛错。 */
export function readWatermarkRect(scope: unknown, id: string, timeout = QUERY_TIMEOUT): Promise<WatermarkRect | null> {
  return new Promise<WatermarkRect | null>((resolve) => {
    let settled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const finish = (value: WatermarkRect | null) => {
      if (settled) return
      settled = true
      if (timer !== null) clearTimeout(timer)
      resolve(value)
    }

    timer = setTimeout(() => finish(null), timeout)

    try {
      if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
        finish(null)
        return
      }
      const query = uni.createSelectorQuery()
      if (!query || typeof query.in !== 'function') {
        finish(null)
        return
      }
      query.in(scope).select(`#${id}`).boundingClientRect()
      query.exec((rects) => {
        if (!Array.isArray(rects) || rects.length === 0) {
          finish(null)
          return
        }
        finish(readRect(rects[0]))
      })
    } catch {
      finish(null)
    }
  })
}

/** 全屏回退：拿不到节点矩形时用窗口尺寸；没有窗口信息则保持失败。 */
export function readWatermarkWindowSize(): WatermarkRect | null {
  try {
    if (typeof uni === 'undefined') return null
    const windowInfo = typeof uni.getWindowInfo === 'function' ? uni.getWindowInfo() : undefined
    const fromWindow = readRect(windowInfo)
    if (fromWindow) return fromWindow
    const systemInfo = typeof uni.getSystemInfoSync === 'function' ? uni.getSystemInfoSync() : undefined
    return readRect(systemInfo)
  } catch {
    return null
  }
}

function readRect(raw: unknown): WatermarkRect | null {
  if (!raw || typeof raw !== 'object') return null
  const source = raw as Record<string, unknown>
  const width = toPositive(source.width) ?? toPositive(source.windowWidth) ?? toPositive(source.screenWidth)
  const height = toPositive(source.height) ?? toPositive(source.windowHeight) ?? toPositive(source.screenHeight)
  if (width === null || height === null) return null
  return { width, height }
}

function toPositive(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

/** 尺寸观察句柄：只负责通知与断开，不把 observer 暴露为组件公开 API。 */
export interface WatermarkResizeObserverHandle {
  mode: 'uni' | 'web'
  disconnect: () => void
}

interface WatermarkResizeObserver {
  observe: (target: unknown) => void
  disconnect?: () => void
}

interface WatermarkResizeObserverConstructor {
  new (callback: () => void): WatermarkResizeObserver
}

declare const UniResizeObserver: WatermarkResizeObserverConstructor | undefined

/**
 * 解析模板 ref：
 * - App 原生端通常是 UniElement；
 * - Web 端组件实例可能带 `$el`，优先取真实节点。
 */
export function resolveWatermarkObserverTarget(value: unknown): unknown | null {
  if (!value || typeof value !== 'object') return null
  const element = (value as { $el?: unknown }).$el
  if (element && typeof element === 'object') return element
  return value
}

/**
 * App 优先公开 `UniResizeObserver`，Web 使用公开 `ResizeObserver`。
 * 都不可用或 observe 失败时返回 null，由组件保留挂载测量/窗口 resize/页面恢复路径，
 * 不降级为轮询。
 */
export function createWatermarkResizeObserver(target: unknown, onNotify: () => void): WatermarkResizeObserverHandle | null {
  if (!target) return null
  let observer: WatermarkResizeObserver | null = null
  try {
    if (typeof UniResizeObserver !== 'undefined') {
      observer = new UniResizeObserver(() => onNotify())
      observer.observe(target)
      return { mode: 'uni', disconnect: () => safeDisconnect(observer as WatermarkResizeObserver) }
    }
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => onNotify()) as unknown as WatermarkResizeObserver
      observer.observe(target)
      return { mode: 'web', disconnect: () => safeDisconnect(observer as WatermarkResizeObserver) }
    }
  } catch {
    if (observer) safeDisconnect(observer)
    return null
  }
  return null
}

function safeDisconnect(observer: WatermarkResizeObserver) {
  try {
    observer.disconnect?.()
  } catch {
    // 断开失败不阻断卸载流程。
  }
}
