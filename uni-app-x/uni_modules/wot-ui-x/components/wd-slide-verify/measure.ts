/**
 * SlideVerify 只测量自身根节点，使用公开 `uni.createSelectorQuery`，不访问 DOM、VNode 或实例私有字段。
 * 本文件只描述矩形校验、几何计算与请求生命周期，可在三端共用并单测。
 */

/** 单次 boundingClientRect 超时；超时按测量失败处理。 */
const SLIDE_VERIFY_MEASURE_TIMEOUT = 500

/** 单次 boundingClientRect 结果；只保留几何计算所需字段。 */
export interface SlideVerifyRect {
  left: number
  top: number
  width: number
  height: number
}

/** 一次有效测量的结果；maxPosition 与旧版一致为 max(0, width - height)。 */
export interface SlideVerifyGeometry {
  width: number
  height: number
  maxPosition: number
}

export type SlideVerifyRectReader = (id: string, done: (rect: SlideVerifyRect | null) => void) => void
export type SlideVerifyGeometryCommit = (geometry: SlideVerifyGeometry | null) => void

/** 隐藏、未布局、NaN 或零尺寸一律视为无效，避免把 0 尺寸当成可验证距离。 */
export function isValidSlideVerifyRect(rect: SlideVerifyRect | null | undefined): rect is SlideVerifyRect {
  if (!rect) return false
  return [rect.left, rect.top, rect.width, rect.height].every((value) => Number.isFinite(value)) && rect.width > 0 && rect.height > 0
}

/** 由实测矩形生成几何；任一边无效则返回 null。 */
export function createSlideVerifyGeometry(rect: SlideVerifyRect | null | undefined): SlideVerifyGeometry | null {
  if (!isValidSlideVerifyRect(rect)) return null
  return {
    width: rect.width,
    height: rect.height,
    maxPosition: Math.max(0, rect.width - rect.height)
  }
}

/**
 * 只有 maxPosition > 0 时才存在真实可拖动距离。
 * 旧版在 0 尺寸或宽高相等时 maxPosition = 0，任意轻点都会满足容差而误判成功；
 * 这里把“无可滑动距离”排除在成功之外，属于明确记录在 handoff 的兼容修正。
 */
export function isSlideVerifyGeometryUsable(geometry: SlideVerifyGeometry | null | undefined): geometry is SlideVerifyGeometry {
  return !!geometry && Number.isFinite(geometry.maxPosition) && geometry.maxPosition > 0
}

interface SlideVerifyQueryNode {
  boundingClientRect: () => SlideVerifyQuery
}
interface SlideVerifyQuery {
  in: (scope: unknown) => SlideVerifyQuery
  select: (selector: string) => SlideVerifyQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface SlideVerifyQueryHost {
  createSelectorQuery?: () => SlideVerifyQuery
}
declare const uni: SlideVerifyQueryHost

function toSlideVerifyRect(value: unknown): SlideVerifyRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  return {
    left: Number(source.left),
    top: Number(source.top),
    width: Number(source.width),
    height: Number(source.height)
  }
}

/**
 * 用公开 selector query 查询本组件实例根节点。
 * 查询 API 不可用、同步抛错或返回结构不符时都回调 null，由控制器走失败路径。
 */
export function readSlideVerifyRect(scope: unknown, id: string, done: (rect: SlideVerifyRect | null) => void): void {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    let query = uni.createSelectorQuery()
    if (scope !== undefined && scope !== null && typeof query.in === 'function') {
      query = query.in(scope)
    }
    query.select('#' + id).boundingClientRect()
    query.exec((rects) => {
      if (!Array.isArray(rects) || rects.length < 1) {
        done(null)
        return
      }
      done(toSlideVerifyRect(rects[0]))
    })
  } catch {
    done(null)
  }
}

export interface SlideVerifyMeasureController {
  /** 发起一次测量；新请求让旧请求失效，返回本次几何或 null。 */
  update: () => Promise<SlideVerifyGeometry | null>
  /** 取消在途请求并让迟到回调失效，不修改已提交几何。 */
  cancel: () => void
  /** 卸载保护：取消请求，之后任何晚到回调与 update 都不再提交。 */
  dispose: () => void
}

/**
 * 请求代次控制器：超时、取消、并发 init 与卸载都只让最新请求提交。
 * 无效矩形、超时与读取失败都会提交 null，保证“未有效测量”不被当成可验证状态。
 */
export function createSlideVerifyMeasure(
  read: SlideVerifyRectReader,
  commit: SlideVerifyGeometryCommit,
  id: string,
  timeout = SLIDE_VERIFY_MEASURE_TIMEOUT
): SlideVerifyMeasureController {
  let cancelRequest: (() => void) | undefined
  let disposed = false
  let generation = 0

  function update(): Promise<SlideVerifyGeometry | null> {
    cancelRequest?.()
    cancelRequest = undefined
    if (disposed) return Promise.resolve(null)
    generation += 1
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
      function finish(rect: SlideVerifyRect | null) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancelRequest = undefined
        const geometry = createSlideVerifyGeometry(rect)
        commit(geometry)
        resolve(geometry)
      }
      try {
        read(id, finish)
      } catch {
        finish(null)
      }
    })
  }

  function cancel() {
    cancelRequest?.()
    cancelRequest = undefined
    generation += 1
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancelRequest?.()
    cancelRequest = undefined
    generation += 1
  }

  return { update, cancel, dispose }
}
