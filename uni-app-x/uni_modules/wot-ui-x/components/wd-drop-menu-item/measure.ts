interface ItemRect {
  top?: number
  width?: number
  height?: number
}

interface SelectorQueryNode {
  boundingClientRect: (callback: (rect: ItemRect | null) => void) => SelectorQueryNode
  exec: () => void
}

interface ItemSelectorQuery {
  in?: (scope: object) => ItemSelectorQuery
  select: (selector: string) => SelectorQueryNode
}

interface ItemUniApi {
  createSelectorQuery?: () => ItemSelectorQuery
}

declare const uni: ItemUniApi

export interface ItemMeasuredRect {
  width: number
  height: number
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** 只接受有真实宽高的矩形；0 尺寸代表未挂载或隐藏，不作为测量成功。 */
export function resolveItemRect(rect: ItemRect | null | undefined): ItemMeasuredRect | null {
  if (!rect || typeof rect !== 'object') return null
  const width = finite(rect.width)
  const height = finite(rect.height)
  if (width === null || height === null || width <= 0 || height <= 0) return null
  return { width, height }
}

/** 用组件作用域内的唯一 id 查询内容；微信插槽节点归属原组件作用域。 */
export function readItemRect(id: string, done: (rect: ItemMeasuredRect | null) => void, scope?: object) {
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
      .boundingClientRect((rect) => done(resolveItemRect(rect)))
      .exec()
  } catch {
    done(null)
  }
}

export interface ItemRectReader {
  measure: () => Promise<ItemMeasuredRect | null>
  cancel: () => void
  dispose: () => void
}

/** 有上限的内容测量；快速重开和卸载后旧结果不会覆盖新面板。 */
export function createItemRectReader(read: (done: (rect: ItemMeasuredRect | null) => void) => void, timeout = 500): ItemRectReader {
  let cancelRequest: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<ItemMeasuredRect | null> {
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
      function finish(rect: ItemMeasuredRect | null) {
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
