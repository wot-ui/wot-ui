/**
 * Navbar 占位高度测量。
 *
 * 只测量本实例渲染的导航栏节点，不依赖公共测量器或其它组件的内部 helper；
 * 本文件不访问 Vue 私有字段，只接受调用方传入的作用域与节点 id。
 */

/** 一次 boundingClientRect 结果；只保留占位计算需要的字段。 */
export interface NavbarRect {
  left: number
  top: number
  width: number
  height: number
}

/** 隐藏或未布局的零尺寸结果视为无效，不写入 0 高占位。 */
export function isValidNavbarRect(rect: NavbarRect | null | undefined, allowZeroWidth = false): rect is NavbarRect {
  return (
    !!rect &&
    Number.isFinite(rect.left) &&
    Number.isFinite(rect.top) &&
    Number.isFinite(rect.width) &&
    Number.isFinite(rect.height) &&
    (allowZeroWidth ? rect.width >= 0 : rect.width > 0) &&
    rect.height > 0
  )
}

export type NavbarRectReader = (done: (rect: NavbarRect | null) => void) => void

export interface NavbarMeasureController {
  /** 发起一次测量；新请求取消旧请求。有效结果返回请求的尺寸，否则返回 null。 */
  measure: () => Promise<number | null>
  /** 取消在途请求，之后到达的回调不再提交。 */
  cancel: () => void
  /** 卸载保护：取消请求并使后续 measure 直接返回 null。 */
  dispose: () => void
}

interface NavbarQueryNode {
  boundingClientRect: () => NavbarQuery
}
interface NavbarQuery {
  in: (scope: unknown) => NavbarQuery
  select: (selector: string) => NavbarQueryNode
  exec: (done: (result: unknown) => void) => void
}
interface NavbarQueryHost {
  createSelectorQuery?: () => NavbarQuery
}
declare const uni: NavbarQueryHost

function toRect(value: unknown): NavbarRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  return {
    left: Number(source.left),
    top: Number(source.top),
    width: source.width == null ? Number.NaN : Number(source.width),
    height: Number(source.height)
  }
}

/**
 * 使用公开 `createSelectorQuery` 查询本组件内部的导航栏节点。
 * 查询不可用、同步异常或返回空结果时都回调 null，由控制器走失败路径。
 */
export function readNavbarRect(scope: unknown, id: string, done: (rect: NavbarRect | null) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(scope)
    query.select('#' + id).boundingClientRect()
    query.exec((result) => {
      // 单节点查询在小程序返回数组，在部分适配层可能直接返回对象，两种都接受。
      const value = Array.isArray(result) ? result[0] : result
      const rect = toRect(value)
      // 空插槽可有高度但宽度为零，是否允许零宽由测量用途决定。
      done(isValidNavbarRect(rect, true) ? rect : null)
    })
  } catch {
    done(null)
  }
}

/**
 * 请求 generation 控制器：新请求、cancel 与 dispose 都会让旧回调失效；
 * 超时按失败结束，避免布局未就绪时永远等待。
 */
export function createNavbarMeasure(
  read: NavbarRectReader,
  timeout = 500,
  dimension: 'side' | 'width' | 'height' = 'height'
): NavbarMeasureController {
  let cancelRequest: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<number | null> {
    cancelRequest?.()
    cancelRequest = undefined
    if (disposed) return Promise.resolve(null)
    generation++
    const ticket = generation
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
      function finish(rect: NavbarRect | null) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancelRequest = undefined
        resolve(isValidNavbarRect(rect, dimension === 'side') ? rect[dimension === 'height' ? 'height' : 'width'] : null)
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
