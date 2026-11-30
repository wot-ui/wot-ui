/**
 * Segmented 只测量自身渲染的选项节点，不依赖公共测量适配器，也不引用 Tabs 的私有模块。
 * 该文件只描述矩形校验、滑块几何与请求生命周期，不访问 DOM 或 Vue 内部字段。
 */

/** 单次 boundingClientRect 结果；只保留计算滑块所需的字段。 */
export interface SegmentedRect {
  left: number
  top: number
  width: number
  height: number
}

/** 滑块几何：宽度取当前选中项，偏移取前面项目宽度之和。 */
export interface SliderGeometry {
  width: number
  offset: number
}

export type SegmentedRects = readonly (SegmentedRect | null)[] | null
export type SegmentedRectReader = (ids: readonly string[], done: (rects: SegmentedRects) => void) => void
export type SliderCommit = (geometry: SliderGeometry | null, animate: boolean) => void

export interface SegmentedMeasureController {
  /** 发起一次测量；新请求会取消旧请求，返回本次几何或 null。 */
  update: (ids: readonly string[], activeIndex: number, animation?: boolean) => Promise<SliderGeometry | null>
  /** 立即取消旧请求，保留已放置几何和动画连续性。 */
  invalidate: () => void
  /** 清除几何与动画状态，不提交坐标。 */
  reset: () => void
  /** 卸载保护：取消未完成请求，之后任何晚到回调都不再提交。 */
  dispose: () => void
}

function isValidRect(rect: SegmentedRect | null | undefined): rect is SegmentedRect {
  return !!rect && [rect.left, rect.top, rect.width, rect.height].every((value) => Number.isFinite(value)) && rect.width > 0 && rect.height > 0
}

/**
 * 只接受计算当前滑块所需的矩形：当前项及之前所有项目都必须有效。
 * 隐藏、零尺寸、NaN 或索引越界都返回 null，不产生 width:undefined/NaN 或过期坐标。
 */
export function resolveSliderGeometry(rects: SegmentedRects, activeIndex: number): SliderGeometry | null {
  if (!rects || activeIndex < 0 || activeIndex >= rects.length) return null
  const active = rects[activeIndex]
  if (!isValidRect(active)) return null
  let offset = 0
  for (let index = 0; index < activeIndex; index++) {
    const rect = rects[index]
    if (!isValidRect(rect)) return null
    offset += rect.width
  }
  return { width: active.width, offset }
}

/**
 * 请求 generation 控制器：超时、取消与卸载都只让最新请求提交。
 * 首次成功放置不带动画；失败或隐藏后恢复也按首次处理，避免从旧坐标滑入。
 */
export function createSegmentedMeasure(read: SegmentedRectReader, commit: SliderCommit, timeout = 500): SegmentedMeasureController {
  let cancel: (() => void) | undefined
  let placed = false
  let disposed = false
  let generation = 0

  function update(ids: readonly string[], activeIndex: number, animation = true): Promise<SliderGeometry | null> {
    cancel?.()
    cancel = undefined
    if (disposed) return Promise.resolve(null)
    if (ids.length === 0 || activeIndex < 0 || activeIndex >= ids.length) {
      reset()
      return Promise.resolve(null)
    }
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
      cancel = abort
      function finish(rects: SegmentedRects) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancel = undefined
        const geometry = resolveSliderGeometry(rects, activeIndex)
        commit(geometry, placed && animation && geometry !== null)
        placed = geometry !== null
        resolve(geometry)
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
    generation++
  }

  function reset() {
    if (disposed) return
    cancel?.()
    cancel = undefined
    generation++
    placed = false
    commit(null, false)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancel?.()
    cancel = undefined
    generation++
    placed = false
  }

  return { update, invalidate, reset, dispose }
}
