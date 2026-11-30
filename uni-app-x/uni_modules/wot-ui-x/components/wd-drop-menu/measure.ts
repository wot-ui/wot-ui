import type { DropDirection, DropMenuBox } from './types'

interface MenuRect {
  top?: number
  bottom?: number
  width?: number
  height?: number
}

interface SelectorQueryNode {
  boundingClientRect: (callback: (rect: MenuRect | null) => void) => SelectorQueryNode
  exec: () => void
}

interface SelectorQuery {
  in?: (scope: object) => SelectorQuery
  select: (selector: string) => SelectorQueryNode
}

interface WindowInfo {
  windowHeight?: number
  screenHeight?: number
}

interface MeasureUniApi {
  createSelectorQuery?: () => SelectorQuery
  getWindowInfo?: () => WindowInfo | undefined
  getSystemInfoSync?: () => WindowInfo | undefined
}

declare const uni: MeasureUniApi

export interface MeasuredRect {
  top: number
  bottom: number
  width: number
  height: number
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** 只接受有真实宽高的矩形；隐藏和未挂载节点的 0 尺寸不能当作测量成功。 */
export function resolveMeasuredRect(rect: MenuRect | null | undefined): MeasuredRect | null {
  if (!rect || typeof rect !== 'object') return null
  const top = finite(rect.top)
  const height = finite(rect.height)
  const width = finite(rect.width)
  if (top === null || height === null || width === null || height <= 0 || width <= 0) return null
  const bottom = finite(rect.bottom) ?? top + height
  if (bottom <= top) return null
  return { top, bottom, width, height }
}

/** 读取窗口内容高度；优先 getWindowInfo，缺失时退回 getSystemInfoSync。 */
export function readWindowHeight(): number {
  try {
    if (typeof uni === 'undefined') return 0
    const raw =
      typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : undefined
    const height = finite(raw?.windowHeight) ?? finite(raw?.screenHeight)
    return height !== null && height > 0 ? height : 0
  } catch {
    return 0
  }
}

/**
 * 用已渲染元素的矩形换算一次面板位置。
 * down：offset 取菜单 bottom，可用高度为窗口高度减 bottom；
 * up：offset 取窗口高度减菜单 top，可用高度为 top。
 * 这里返回内容区坐标；调用方仅在 Web fixed 层加上 readFixedInset，避免写死导航高度。
 */
export function resolveMenuBox(rect: MenuRect | null | undefined, windowHeight: number, direction: DropDirection): DropMenuBox | null {
  const measured = resolveMeasuredRect(rect)
  if (!measured) return null
  if (direction === 'down') {
    return {
      offset: measured.bottom,
      available: windowHeight > 0 ? Math.max(0, windowHeight - measured.bottom) : null
    }
  }
  if (windowHeight <= 0) return null
  return {
    offset: Math.max(0, windowHeight - measured.top),
    available: Math.max(0, measured.top)
  }
}

/** 作用域唯一的 id 查询；门户内外的面板内容都可读取。 */
export function readElementRect(id: string, done: (rect: MeasuredRect | null) => void, scope?: object) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    let query = uni.createSelectorQuery()
    if (scope && typeof query.in === 'function') query = query.in(scope)
    if (!query || typeof query.select !== 'function') {
      done(null)
      return
    }
    query
      .select(`#${id}`)
      .boundingClientRect((rect) => done(resolveMeasuredRect(rect)))
      .exec()
  } catch {
    done(null)
  }
}

/** 每次展开前读取菜单真实矩形并按方向换算一次。 */
export function readMenuBox(id: string, direction: DropDirection, done: (box: DropMenuBox | null) => void) {
  readElementRect(id, (rect) => done(resolveMenuBox(rect, readWindowHeight(), direction)))
}

export interface RectReader {
  /** 新请求会让旧请求以 null 结束；超时、卸载和迟到回调都不提交。 */
  measure: () => Promise<MeasuredRect | null>
  cancel: () => void
  dispose: () => void
}

/** 有上限的矩形读取控制器；快速切项和卸载后旧结果不会覆盖新状态。 */
export function createRectReader(read: (done: (rect: MeasuredRect | null) => void) => void, timeout = 500): RectReader {
  let cancelRequest: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<MeasuredRect | null> {
    if (disposed) return Promise.resolve(null)
    cancelRequest?.()
    cancelRequest = undefined
    const ticket = ++generation
    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), timeout)
      const abort = () => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolve(null)
      }
      cancelRequest = abort
      function finish(rect: MeasuredRect | null) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancelRequest = undefined
        resolve(rect)
      }
      try {
        read(finish)
      } catch {
        finish(null)
      }
    })
  }

  function cancel() {
    if (disposed) return
    cancelRequest?.()
    cancelRequest = undefined
    generation++
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancelRequest?.()
    cancelRequest = undefined
    generation++
  }

  return { measure, cancel, dispose }
}

/** Web selectorQuery 返回内容区坐标；fixed 层需要窗口顶部/底部偏移。 */
export function readFixedInset(direction: DropDirection): number {
  let inset = 0
  // #ifdef WEB
  try {
    const info = uni.getWindowInfo?.() as { windowTop?: number; windowBottom?: number } | undefined
    inset = direction === 'down' ? info?.windowTop ?? 0 : info?.windowBottom ?? 0
  } catch {
    /* 保持零偏移 */
  }
  // #endif
  return Number.isFinite(inset) ? inset : 0
}
