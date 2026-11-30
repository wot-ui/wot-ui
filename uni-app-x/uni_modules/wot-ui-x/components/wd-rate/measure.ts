/**
 * Rate 只测量自身渲染的星星节点，不依赖公共测量适配器，也不引用其它组件的私有模块。
 * 该文件只描述矩形校验、命中测试与请求生命周期，不访问 DOM 或 Vue 内部字段。
 */

/** 单次 boundingClientRect 结果；只保留命中测试所需字段。 */
export interface RateRect {
  left: number
  top: number
  width: number
  height: number
}

export type RateRects = readonly (RateRect | null)[] | null
export type RateRectReader = (ids: readonly string[], done: (rects: RateRects) => void) => void
export type RateRectsCommit = (rects: RateRects) => void

/** 命中结果：半星由左半区决定，边界中点归全星。 */
export interface RateHit {
  index: number
  half: boolean
  value: number
}

/** 零尺寸、NaN、无穷值都视为未就绪，不参与命中或位置计算。 */
export function isValidRateRect(rect: RateRect | null | undefined): rect is RateRect {
  if (!rect) return false
  return [rect.left, rect.top, rect.width, rect.height].every((value) => Number.isFinite(value)) && rect.width > 0 && rect.height > 0
}

/**
 * 只命中最先满足 left <= clientX <= left + width 的有效星星；
 * 落在间距、两端之外或无效矩形时返回 null，不吸附最近星星（与旧行为一致）。
 */
export function hitTestRate(rects: RateRects, clientX: number, allowHalf: boolean): RateHit | null {
  if (!rects || !Number.isFinite(clientX)) return null
  for (let index = 0; index < rects.length; index++) {
    const rect = rects[index]
    if (!isValidRateRect(rect)) continue
    if (clientX < rect.left || clientX > rect.left + rect.width) continue
    const half = allowHalf && clientX - rect.left < rect.width / 2
    return { index, half, value: index + (half ? 0.5 : 1) }
  }
  return null
}

export interface RateMeasureController {
  /** 发起一次测量；新请求取消旧请求，并按本次 ids 数量校验结果。 */
  update: (ids: readonly string[]) => Promise<RateRects>
  /** 立即使旧请求失效，但保留已放置的矩形。 */
  invalidate: () => void
  /** 取消旧请求并清除已放置矩形。 */
  reset: () => void
  /** 卸载保护：取消未完成请求，之后任何晚到回调都不再提交。 */
  dispose: () => void
}

/**
 * 请求代次控制器：超时、取消与卸载都只让最新请求提交。
 * 查询结果必须与本次 ids 一一对应（长度一致），否则提交 null，避免索引错位后命中错误星星。
 */
export function createRateMeasure(read: RateRectReader, commit: RateRectsCommit, timeout = 500): RateMeasureController {
  let cancel: (() => void) | undefined
  let disposed = false
  let generation = 0

  function update(ids: readonly string[]): Promise<RateRects> {
    cancel?.()
    cancel = undefined
    if (disposed) return Promise.resolve(null)
    if (ids.length === 0) {
      commit(null)
      return Promise.resolve(null)
    }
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
      cancel = abort
      function finish(rects: RateRects) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancel = undefined
        const value = rects && rects.length === ids.length ? rects : null
        commit(value)
        resolve(value)
      }
      try {
        read(ids, finish)
      } catch {
        finish(null)
      }
    })
  }

  function invalidate() {
    cancel?.()
    cancel = undefined
    generation += 1
  }

  function reset() {
    if (disposed) return
    cancel?.()
    cancel = undefined
    generation += 1
    commit(null)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancel?.()
    cancel = undefined
    generation += 1
  }

  return { update, invalidate, reset, dispose }
}
