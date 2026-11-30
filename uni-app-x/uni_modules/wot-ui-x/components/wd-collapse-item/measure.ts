/** 单次 boundingClientRect 结果；只保留高度。 */
export interface CollapseBodyRect {
  height?: number
}

/** 只接受正的有限高度；0、负值、缺失和 NaN 都视为布局未就绪。 */
export function resolveCollapseBodyHeight(rect: unknown): number | null {
  if (!rect || typeof rect !== 'object') return null
  const height = Number((rect as CollapseBodyRect).height)
  return Number.isFinite(height) && height > 0 ? height : null
}

/** 读取器既接受已归一化的数字，也接受原始 rect；两种输入都收敛为正值或 null。 */
function toCollapseHeight(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  return resolveCollapseBodyHeight(value)
}

interface CollapseQueryNode {
  boundingClientRect: () => CollapseQuery
}
interface CollapseQuery {
  in: (scope: unknown) => CollapseQuery
  select: (selector: string) => CollapseQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface CollapseQueryHost {
  createSelectorQuery?: () => CollapseQuery
}
declare const uni: CollapseQueryHost

/**
 * 使用公开 createSelectorQuery 查询本组件内容节点。
 * 查询不可用、同步异常或返回为空时都回调 null，由控制器走“无固定高度”路径。
 */
export function readCollapseBodyHeight(scope: unknown, bodyId: string, done: (height: number | null) => void) {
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
    scoped.select(`#${bodyId}`).boundingClientRect()
    scoped.exec((rects) => {
      if (!Array.isArray(rects) || rects.length < 1) {
        done(null)
        return
      }
      done(resolveCollapseBodyHeight(rects[0]))
    })
  } catch {
    done(null)
  }
}

export interface CollapseHeightReader {
  /** 读取内容高度；新请求会立即让旧请求以 null 结束。 */
  measure: () => Promise<number | null>
  /** 取消当前请求但保留可用状态。 */
  cancel: () => void
  /** 卸载时调用；之后不再产生任何结果。 */
  dispose: () => void
}

/**
 * 请求代次控制器：新请求、cancel 和 dispose 都会让旧回调失效，
 * 超时按 null 结束，避免布局未就绪时一直等待；迟到的原生回调不会回写高度。
 */
export function createCollapseHeightReader(read: (done: (height: number | null) => void) => void, timeout = 500): CollapseHeightReader {
  let cancelRequest: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<number | null> {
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
      function finish(height: unknown) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancelRequest = undefined
        resolve(toCollapseHeight(height))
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
