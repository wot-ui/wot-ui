/**
 * Tabbar 占位高度测量：只查询组件自己的 `.wd-tabbar` 节点。
 * 查询不可用、结构不符、零尺寸、超时、取消或卸载都回调 null，不用旧的或推测的高度冒充测量结果。
 */
export interface TabbarRect {
  width: number
  height: number
}

export type TabbarRectReader = (done: (rect: TabbarRect | null) => void) => void

interface TabbarQueryNode {
  boundingClientRect: () => TabbarQuery
}
interface TabbarQuery {
  in: (scope: unknown) => TabbarQuery
  select: (selector: string) => TabbarQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface TabbarQueryHost {
  createSelectorQuery?: () => TabbarQuery
}
declare const uni: TabbarQueryHost

function toRect(value: unknown): TabbarRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  const width = Number(source.width)
  const height = Number(source.height)
  if (!Number.isFinite(width) || !Number.isFinite(height) || height <= 0) return null
  return { width, height }
}

/** 使用公开 createSelectorQuery 查询本组件内层节点；失败统一回调 null。 */
export function readTabbarRect(scope: unknown, selector: string, done: (rect: TabbarRect | null) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(scope)
    query.select(selector).boundingClientRect()
    query.exec((rects) => {
      if (!Array.isArray(rects) || rects.length < 1) {
        done(null)
        return
      }
      done(toRect(rects[0]))
    })
  } catch {
    done(null)
  }
}

export interface TabbarMeasureController {
  /** 测量一次；新请求、cancel、dispose 或超时都让旧回调失效。 */
  measure: () => Promise<number | null>
  /** 取消在途请求并让结果作废，不改变以后再次测量的能力。 */
  cancel: () => void
  /** 卸载清理；之后 measure 立即返回 null。 */
  dispose: () => void
}

/** 请求代次控制器：只有最新一次、且高度为正的测量结果可以提交。 */
export function createTabbarMeasure(read: TabbarRectReader, timeout = 500): TabbarMeasureController {
  let cancelRequest: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<number | null> {
    cancelRequest?.()
    cancelRequest = undefined
    if (disposed) return Promise.resolve(null)
    generation++
    const ticket = generation
    return new Promise<number | null>((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), timeout)
      function settle(value: number | null) {
        if (finished) return
        finished = true
        clearTimeout(timer)
        if (cancelRequest === abort) cancelRequest = undefined
        resolve(disposed || ticket !== generation ? null : value)
      }
      const abort = () => settle(null)
      cancelRequest = abort
      function finish(rect: TabbarRect | null) {
        settle(rect && rect.height > 0 ? rect.height : null)
      }
      try {
        read(finish)
      } catch {
        finish(null)
      }
    })
  }

  function cancel() {
    generation++
    const request = cancelRequest
    cancelRequest = undefined
    request?.()
  }

  function dispose() {
    disposed = true
    cancel()
  }

  return { measure, cancel, dispose }
}
