export interface SelectPickerRect {
  top: number
  height: number
}
export type SelectPickerRects = [SelectPickerRect | null, SelectPickerRect | null, SelectPickerRect | null]
export type SelectPickerRectReader = (selectors: string[], done: (rects: SelectPickerRects | null) => void) => void

/** 与旧版相同：已部分可见时不移动；完全不可见时按内容起点和半个视口高度定位。 */
export function getSelectScrollTop(rects: SelectPickerRects | null): number | null {
  if (!rects || !rects.every((rect) => rect && Number.isFinite(rect.top) && Number.isFinite(rect.height) && rect.height > 0)) return null
  const [viewport, content, target] = rects as [SelectPickerRect, SelectPickerRect, SelectPickerRect]
  if (target.top + target.height > viewport.top && target.top < viewport.top + viewport.height) return null
  return Math.max(0, target.top - content.top - viewport.height / 2)
}

/** 一次布局等待 + 有限查询超时；新请求、关闭及卸载立即取消旧回调。 */
export function createSelectPickerMeasure(read: SelectPickerRectReader, commit: (top: number) => void, queryTimeout = 500) {
  let generation = 0
  let disposed = false
  let delay: ReturnType<typeof setTimeout> | undefined
  let timeout: ReturnType<typeof setTimeout> | undefined
  function cancel() {
    generation++
    clearTimeout(delay)
    clearTimeout(timeout)
    delay = undefined
    timeout = undefined
  }
  function request(selectors: string[]) {
    cancel()
    if (disposed) return
    const ticket = generation
    delay = setTimeout(() => {
      delay = undefined
      let settled = false
      const done = (rects: SelectPickerRects | null) => {
        if (settled || disposed || ticket !== generation) return
        settled = true
        clearTimeout(timeout)
        timeout = undefined
        const top = getSelectScrollTop(rects)
        if (top !== null) commit(top)
      }
      timeout = setTimeout(() => done(null), queryTimeout)
      try {
        read(selectors, done)
      } catch {
        done(null)
      }
    }, 67)
  }
  return {
    request,
    cancel,
    dispose() {
      disposed = true
      cancel()
    }
  }
}
