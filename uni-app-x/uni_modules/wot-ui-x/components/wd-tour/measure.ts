/**
 * wd-tour 的公开测量适配器。
 *
 * 只使用 `uni.createSelectorQuery()`、`boundingClientRect`、`selectViewport().scrollOffset()`
 * 与 `uni.getWindowInfo()`（缺失时退回 `getSystemInfoSync`）这些公开能力：
 * - `scope` 存在时用 `.in(scope)` 限定范围；未传时保持页面作用域，与旧版一致；
 * - 矩形坐标是相对内容区域的 border box；Web 加上 windowTop 后用于 fixed 层；
 * - 查询超时、异常、空结果、非有限值一律返回 null，由组件决定重试或进入缺失策略，
 *   不用 0 矩形伪造成功。
 */

import type { TourRect } from './geometry'

interface TourQueryNode {
  boundingClientRect: (callback?: (rect: unknown) => void) => TourQuery
  scrollOffset: (callback: (offset: unknown) => void) => TourQuery
}

interface TourQuery {
  in?: (scope: unknown) => TourQuery
  select: (selector: string) => TourQueryNode
  selectViewport: () => TourQueryNode
  exec: (callback?: (result: unknown) => void) => void
}

interface TourUniWindowInfo {
  windowWidth?: number
  windowHeight?: number
  screenWidth?: number
  screenHeight?: number
  statusBarHeight?: number
  windowTop?: number
  windowBottom?: number
}

/** 公开 `uni.pageScrollTo` 选项；组件只透传，不在测量层决策。 */
export interface TourScrollToOptions {
  scrollTop?: number
  selector?: string
  offsetTop?: number
  duration?: number
  success?: () => void
  fail?: () => void
}

interface TourUniApi {
  createSelectorQuery?: () => TourQuery
  getWindowInfo?: () => TourUniWindowInfo | undefined
  getSystemInfoSync?: () => TourUniWindowInfo | undefined
  getMenuButtonBoundingClientRect?: () => { top?: number } | undefined
  pageScrollTo?: (options: TourScrollToOptions) => unknown
}

declare const uni: TourUniApi

/** 单次查询超时；超时后结算为 null，不永久挂起。 */
export const TOUR_QUERY_TIMEOUT = 500

/** 显示区域与状态栏信息。 */
export interface TourWindowInfo {
  width: number
  height: number
  statusBarHeight: number
  top: number
  bottom: number
}

function toFinite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function toPositive(value: unknown): number | null {
  const parsed = toFinite(value)
  return parsed !== null && parsed > 0 ? parsed : null
}

/** 解析节点矩形：宽高必须为有限正数，否则视为尚未布局。 */
export function parseTourRect(raw: unknown): TourRect | null {
  if (!raw || typeof raw !== 'object') return null
  const source = raw as Record<string, unknown>
  const width = toPositive(source.width)
  const height = toPositive(source.height)
  const top = toFinite(source.top)
  const left = toFinite(source.left)
  if (width === null || height === null || top === null || left === null) return null
  return { top, left, width, height }
}

/** 读取显示区域；拿不到窗口尺寸时返回 null。 */
export function readTourWindow(): TourWindowInfo | null {
  try {
    if (typeof uni === 'undefined') return null
    const info = typeof uni.getWindowInfo === 'function' ? uni.getWindowInfo() : undefined
    const fallback =
      info && toPositive(info.windowWidth) !== null ? info : typeof uni.getSystemInfoSync === 'function' ? uni.getSystemInfoSync() : info
    if (!fallback) return null
    const width = toPositive(fallback.windowWidth) ?? toPositive(fallback.screenWidth)
    const height = toPositive(fallback.windowHeight) ?? toPositive(fallback.screenHeight)
    if (width === null || height === null) return null
    const top = toFinite(fallback.windowTop) ?? 0
    const bottom = toFinite(fallback.windowBottom) ?? 0
    return { width, height: height + top + bottom, top, bottom, statusBarHeight: toFinite(fallback.statusBarHeight) ?? 0 }
  } catch {
    return null
  }
}

/** 微信自定义导航栏的胶囊顶部；其他平台没有该能力时返回 null。 */
export function readMenuButtonTop(): number | null {
  try {
    if (typeof uni === 'undefined' || typeof uni.getMenuButtonBoundingClientRect !== 'function') return null
    const info = uni.getMenuButtonBoundingClientRect()
    return info ? toFinite(info.top) : null
  } catch {
    return null
  }
}

/** 每个组件实例持有独立查询集合；取消会结算 Promise 并清理计时器。 */
export function createTourMeasure() {
  const cancellations = new Set<() => void>()
  let disposed = false

  function cancel() {
    for (const abort of [...cancellations]) abort()
  }

  function query<T>(run: (finish: (value: T) => void) => void): Promise<T | null> {
    if (disposed) return Promise.resolve(null)
    return new Promise<T | null>((resolve) => {
      let finished = false
      const abort = () => finish(null)
      const timer = setTimeout(abort, TOUR_QUERY_TIMEOUT)
      cancellations.add(abort)
      function finish(value: T | null) {
        if (finished) return
        finished = true
        clearTimeout(timer)
        cancellations.delete(abort)
        resolve(value)
      }
      try {
        run(finish as (value: T) => void)
      } catch {
        finish(null)
      }
    })
  }

  function readRect(selector: string, scope: unknown): Promise<TourRect | null> {
    if (!selector || typeof selector !== 'string') return Promise.resolve(null)
    return query<TourRect>((finish) => {
      if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') return finish(null as unknown as TourRect)
      const base = uni.createSelectorQuery()
      if (!base) return finish(null as unknown as TourRect)
      const selected = scope != null && typeof base.in === 'function' ? base.in(scope) : base
      selected
        .select(selector)
        .boundingClientRect((raw) => {
          const rect = parseTourRect(raw)
          // Web 查询返回内容区坐标，fixed 层使用完整视口；App/微信偏移为 0。
          if (rect) rect.top += readTourWindow()?.top ?? 0
          finish(rect as unknown as TourRect)
        })
        .exec()
    }).then((value) => value ?? null)
  }

  function readScrollTop(): Promise<number | null> {
    return query<number>((finish) => {
      if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') return finish(null as unknown as number)
      const base = uni.createSelectorQuery()
      if (!base) return finish(null as unknown as number)
      base
        .selectViewport()
        .scrollOffset((offset) => {
          const raw = offset && typeof offset === 'object' ? (offset as Record<string, unknown>).scrollTop : undefined
          finish(toFinite(raw) as unknown as number)
        })
        .exec()
    }).then((value) => (typeof value === 'number' && Number.isFinite(value) ? value : null))
  }

  return {
    readRect,
    readScrollTop,
    cancel,
    dispose() {
      disposed = true
      cancel()
    }
  }
}

export type TourMeasure = ReturnType<typeof createTourMeasure>

/** 调用公开 `uni.pageScrollTo`；能力缺失或调用异常时返回 false，由组件保留现状。 */
export function scrollTourPage(options: TourScrollToOptions): boolean {
  try {
    if (typeof uni === 'undefined' || typeof uni.pageScrollTo !== 'function') return false
    uni.pageScrollTo(options)
    return true
  } catch {
    return false
  }
}
