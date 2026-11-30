export interface SwipeActionRect {
  width: number
  height?: number
}

/** 只记录正宽度；0 宽可能是隐藏、未挂载或空操作区，不能当作可用。 */
export interface SwipeActionWidths {
  left: number
  right: number
}

interface SelectorQuery {
  in: (scope: unknown) => SelectorQuery
  select: (selector: string) => SelectorQuery
  boundingClientRect: () => SelectorQuery
  exec: (callback: (rects: (SwipeActionRect | null)[] | null) => void) => void
}

declare const uni: { createSelectorQuery?: () => SelectorQuery }

const MEASURE_TIMEOUT = 500

/** 同一次查询取左右操作区宽度；缺失节点或零宽统一归零。 */
export function resolveSwipeActionWidths(rects: unknown): SwipeActionWidths | null {
  if (!Array.isArray(rects) || rects.length < 2) return null
  const widthOf = (rect: SwipeActionRect | null | undefined) => {
    if (!rect) return 0
    const width = Number(rect.width)
    return Number.isFinite(width) && width > 0 ? width : 0
  }
  return { left: widthOf(rects[0] as SwipeActionRect | null), right: widthOf(rects[1] as SwipeActionRect | null) }
}

/** 公开实例限定查询；作用域必须是组件实例，避免命中同页其他实例。 */
export function readSwipeActionWidths(scope: unknown, leftId: string, rightId: string, done: (widths: SwipeActionWidths | null) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery()
    if (!query || typeof query.in !== 'function') {
      done(null)
      return
    }
    const scoped = query.in(scope)
    scoped.select(`#${leftId}`).boundingClientRect()
    scoped.select(`#${rightId}`).boundingClientRect()
    scoped.exec((rects) => done(resolveSwipeActionWidths(rects)))
  } catch {
    done(null)
  }
}

export interface SwipeActionWidthReader {
  measure: () => Promise<SwipeActionWidths | null>
  dispose: () => void
}

/**
 * 快速重测由后一次请求接管；旧请求立即以 null 结束。
 * 卸载、超时和晚到回调都不会把旧宽度提交给调用方。
 */
export function createSwipeActionWidthReader(read: (done: (widths: SwipeActionWidths | null) => void) => void): SwipeActionWidthReader {
  let revision = 0
  let cancel: (() => void) | undefined
  let disposed = false

  function measure(): Promise<SwipeActionWidths | null> {
    if (disposed) return Promise.resolve(null)
    cancel?.()
    const current = ++revision
    return new Promise((resolve) => {
      let settled = false
      const timer = setTimeout(() => finish(null), MEASURE_TIMEOUT)
      function finish(widths: SwipeActionWidths | null) {
        if (settled || disposed || current !== revision) return
        settled = true
        clearTimeout(timer)
        cancel = undefined
        resolve(widths)
      }
      cancel = () => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        cancel = undefined
        resolve(null)
      }
      try {
        read(finish)
      } catch {
        finish(null)
      }
    })
  }

  function dispose() {
    if (disposed) return
    disposed = true
    revision++
    cancel?.()
    cancel = undefined
  }

  return { measure, dispose }
}
