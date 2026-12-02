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

/** 同批读取 Tabs 自己的节点，页面隐藏或查询失败时由调用方决定是否重试。 */
export function readTabsRects(scope: unknown, selectors: string[], done: (rects: (IndicatorRect | null)[]) => void) {
  try {
    const query = uni.createSelectorQuery().in(scope)
    for (const selector of selectors) query.select(selector).boundingClientRect()
    query.exec((rects) => done(Array.isArray(rects) ? rects : []))
  } catch {
    done([])
  }
}

export function readIndicatorLayout(scope: unknown, id: string, done: (layout: IndicatorLayout | null) => void, slidable = false) {
  const selectors = ['.wd-tabs__nav', '#' + id + '-nav', '#' + id + '-title']
  if (slidable) selectors.push('.wd-tabs__scroller')
  readTabsRects(scope, selectors, (rects) => done(resolveIndicatorLayout(rects)))
}

/** 取消过期测量；失败或隐藏后重新定位不从旧坐标滑入。 */
export function createIndicatorController(read: IndicatorReader, commit: (layout: IndicatorLayout | null, animate: boolean) => void) {
  let pending: { id: string; requireScroll: boolean; result: Promise<void>; cancel: () => void } | undefined
  let placed = false
  let disposed = false
  function update(id: string, animation = true, requireScroll = false): Promise<void> {
    // 同一项的刷新复用显式定位；新的选择、隐藏和卸载仍可立即取消。
    if (pending?.id === id && pending.requireScroll && !requireScroll) return pending.result
    pending?.cancel()
    if (disposed) return Promise.resolve()
    if (!id) {
      reset()
      return Promise.resolve()
    }

    let resolveRequest!: () => void
    const result = new Promise<void>((resolve) => {
      resolveRequest = resolve
    })
    const request = { id, requireScroll, result, cancel: () => finish() }
    let timer: ReturnType<typeof setTimeout>
    let retried = false
    pending = request
    function finish(layout?: IndicatorLayout | null) {
      if (pending !== request) return
      pending = undefined
      clearTimeout(timer)
      if (layout !== undefined) {
        const animate = placed && animation && layout !== null
        placed = layout !== null
        commit(layout, animate)
      }
      resolveRequest()
    }
    function receive(layout: IndicatorLayout | null) {
      if (!requireScroll || layout?.scroll) finish(layout)
    }
    function measure() {
      timer = setTimeout(() => {
        if (pending !== request) return
        if (requireScroll && !retried) {
          // 原生查询可能晚于首个 500ms 窗口。两次查询共享请求，先到的有效滚动几何生效。
          retried = true
          measure()
        } else {
          // 定位两次都未取得视口时保留原位置；普通指示线测量超时仍隐藏。
          finish(requireScroll ? undefined : null)
        }
      }, 500)
      try {
        read(id, receive)
      } catch {
        receive(null)
      }
    }
    measure()
    return result
  }
  function reset() {
    if (disposed) return
    pending?.cancel()
    placed = false
    commit(null, false)
  }
  function dispose() {
    disposed = true
    pending?.cancel()
    placed = false
  }
  return { update, reset, dispose, cancelPending: () => pending?.cancel() }
}
