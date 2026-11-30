/**
 * Slider 只测量自身轨道节点，不引用 Tabs/Segmented/Rate 的内部实现。
 * 控制器负责请求代次、超时与卸载；晚到回调不会提交尺寸。
 */

export interface SliderRect {
  left: number
  top: number
  width: number
  height: number
}

/** 从矩形中解析出与方向相关的起点和长度。 */
export interface SliderTrack {
  start: number
  size: number
}

export type SliderRectReader = (done: (rect: SliderRect | null) => void) => void

export interface SliderMeasureController {
  /** 发起一次测量；新请求取消旧请求，超时或失败解析 null。 */
  measure: () => Promise<SliderRect | null>
  /** 取消在途请求，之后它的回调不再解析为有效结果。 */
  invalidate: () => void
  /** 卸载保护：取消在途请求，之后的 measure 直接返回 null。 */
  dispose: () => void
}

/** 四个字段都必须有限，且宽高都大于 0；隐藏、折叠或 NaN 一律视为无效。 */
export function isValidSliderRect(rect: SliderRect | null | undefined): rect is SliderRect {
  if (!rect) return false
  return [rect.left, rect.top, rect.width, rect.height].every((value) => Number.isFinite(value)) && rect.width > 0 && rect.height > 0
}

/**
 * 水平取 left/width，垂直取 top/height。
 * 无效矩形返回 null，调用方据此跳过去除法，避免 0/Infinity。
 */
export function resolveSliderTrack(rect: SliderRect | null | undefined, vertical: boolean): SliderTrack | null {
  if (!isValidSliderRect(rect)) return null
  const start = vertical ? rect.top : rect.left
  const size = vertical ? rect.height : rect.width
  if (!Number.isFinite(start) || !Number.isFinite(size) || size <= 0) return null
  return { start, size }
}

export function createSliderMeasure(read: SliderRectReader, timeout = 500): SliderMeasureController {
  let cancel: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<SliderRect | null> {
    cancel?.()
    cancel = undefined
    if (disposed) return Promise.resolve(null)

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
      cancel = abort

      function finish(rect: SliderRect | null) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancel = undefined
        resolve(rect)
      }

      try {
        read(finish)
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

  function dispose() {
    if (disposed) return
    disposed = true
    invalidate()
  }

  return { measure, invalidate, dispose }
}
