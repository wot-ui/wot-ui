/** 指示线只测量 Tabs 自己的导航节点，不穿过 Tab 的插槽/组件边界。 */
export interface IndicatorRect {
  left: number
  top: number
  width: number
  height: number
}
export interface IndicatorLayout {
  center: number
  offsetY: number
  itemWidth: number
  textWidth: number
  scroll?: { current: number; target: number }
}
interface NodesRef {
  boundingClientRect: () => Query
}
interface Query {
  in: (scope: unknown) => Query
  select: (selector: string) => NodesRef
  exec: (done: (rects: (IndicatorRect | null)[]) => void) => void
}
declare const uni: { createSelectorQuery: () => Query }
export type IndicatorReader = (id: string, done: (layout: IndicatorLayout | null) => void) => void

/** 将同一次查询的屏幕坐标转换为导航容器内坐标；零尺寸通常表示隐藏，不能提交。 */
export function resolveIndicatorLayout(rects: (IndicatorRect | null)[]): IndicatorLayout | null {
  const [nav, item, text, viewport] = rects
  const valid = (rect: IndicatorRect | null | undefined): rect is IndicatorRect =>
    !!rect && [rect.left, rect.top, rect.width, rect.height].every(Number.isFinite) && rect.width > 0 && rect.height > 0
  if (!valid(nav) || !valid(item)) return null
  const center = item.left - nav.left + item.width / 2
  const layout: IndicatorLayout = {
    center,
    offsetY: item.top + item.height - nav.top - nav.height,
    itemWidth: item.width,
    textWidth: valid(text) ? text.width : 0
  }
  if (valid(viewport)) {
    layout.scroll = { current: Math.max(0, viewport.left - nav.left), target: Math.max(0, center - viewport.width / 2) }
  }
  return layout
}

export function readIndicatorLayout(scope: unknown, id: string, done: (layout: IndicatorLayout | null) => void, slidable = false) {
  try {
    const query = uni.createSelectorQuery().in(scope)
    query.select('.wd-tabs__nav').boundingClientRect()
    query.select('#' + id + '-nav').boundingClientRect()
    query.select('#' + id + '-title').boundingClientRect()
    if (slidable) query.select('.wd-tabs__scroller').boundingClientRect()
    query.exec((rects) => done(Array.isArray(rects) ? resolveIndicatorLayout(rects) : null))
  } catch {
    done(null)
  }
}

/** 取消过期测量；失败或隐藏后重新定位不从旧坐标滑入。 */
export function createIndicatorController(read: IndicatorReader, commit: (layout: IndicatorLayout | null, animate: boolean) => void) {
  let cancel: (() => void) | undefined
  let placed = false
  let disposed = false
  function update(id: string, animation = true): Promise<void> {
    cancel?.()
    if (disposed) return Promise.resolve()
    if (!id) {
      reset()
      return Promise.resolve()
    }
    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), 500)
      const abort = () => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolve()
      }
      cancel = abort
      function finish(layout: IndicatorLayout | null) {
        if (finished || disposed) return
        finished = true
        clearTimeout(timer)
        cancel = undefined
        commit(layout, placed && animation && layout !== null)
        placed = layout !== null
        resolve()
      }
      try {
        read(id, finish)
      } catch {
        finish(null)
      }
    })
  }
  function reset() {
    if (disposed) return
    cancel?.()
    cancel = undefined
    placed = false
    commit(null, false)
  }
  function dispose() {
    disposed = true
    cancel?.()
    cancel = undefined
    placed = false
  }
  return { update, reset, dispose, cancelPending: () => cancel?.() }
}
