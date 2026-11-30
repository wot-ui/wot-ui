/**
 * Sidebar 锚点 Demo 的页面局部适配：测量、坐标换算、反选和请求代次。
 * 只使用公开 createSelectorQuery；不读 VNode/subTree 或组件私有字段。
 * 真实滚动、尺寸与转场仍以三端验收为准，jsdom 只验证这些纯逻辑与调用顺序。
 */

export interface SidebarAnchorRect {
  left: number
  top: number
  width: number
  height: number
}

/** 旧版用 50px 作为“下一个标题接近顶部”的阈值。 */
export const SIDEBAR_ANCHOR_THRESHOLD = 50

export type SidebarAnchorReader = (scrollTop: number, done: (offsets: number[] | null) => void) => void

function isFiniteRect(rect: SidebarAnchorRect | null | undefined): rect is SidebarAnchorRect {
  if (!rect) return false
  return [rect.left, rect.top, rect.width, rect.height].every((value) => Number.isFinite(value)) && rect.width > 0 && rect.height > 0
}

function normalizeScrollTop(scrollTop: number): number {
  return Number.isFinite(scrollTop) ? Math.max(scrollTop, 0) : 0
}

/**
 * 把屏幕坐标换算成滚动内容内坐标：`分类 top - 容器 top + 当前 scrollTop`。
 * 旧版直接使用绝对 top 当作 scrollTop，在页面有偏移或已滚动时都会错位；这里计入容器与滚动量。
 * 容器或任一分类无效（隐藏、零尺寸、非有限）时整体返回 null，不提交半份结果。
 */
export function resolveSidebarAnchorOffsets(
  container: SidebarAnchorRect | null | undefined,
  rects: readonly (SidebarAnchorRect | null | undefined)[],
  scrollTop: number
): number[] | null {
  if (!isFiniteRect(container)) return null
  if (!Array.isArray(rects) || rects.length === 0) return null
  const top = normalizeScrollTop(scrollTop)
  const offsets: number[] = []
  for (const rect of rects) {
    if (!isFiniteRect(rect)) return null
    offsets.push(rect.top - container.top + top)
  }
  return offsets
}

/**
 * 反选：取“标题已经到达或接近顶部”的最后一个分类。
 * 与旧版“只找 scrollTop 下方 50px 内的下一个标题”不同，这个规则在向上滚动时也成立，
 * 不会把已经滚过的下一分类误判为当前项（差异见 handoff）。
 */
export function resolveSidebarAnchorIndex(offsets: readonly number[], scrollTop: number, threshold = SIDEBAR_ANCHOR_THRESHOLD): number {
  if (!Array.isArray(offsets) || offsets.length === 0) return -1
  const top = normalizeScrollTop(scrollTop)
  let index = -1
  for (let position = 0; position < offsets.length; position++) {
    if (offsets[position] <= top + threshold) index = position
  }
  return index < 0 ? 0 : index
}

export interface SidebarAnchorOptions {
  /** 读取当前 scrollTop 下的内容内偏移。 */
  read: SidebarAnchorReader
  /** 可选的偏移快照输出，便于页面/测试观察；不参与渲染。 */
  setOffsets?: (offsets: readonly number[] | null) => void
  setScrollTop: (scrollTop: number) => void
  setActive: (index: number) => void
  /** 首次成功测量后定位的初始选中项。 */
  initialIndex?: number
  threshold?: number
}

export interface SidebarAnchorController {
  /** 请求测量；initial=true 时首次成功测量后滚到 initialIndex。 */
  measure: (scrollTop?: number, initial?: boolean) => void
  /** 点击定位：先更新选中项，再滚动到已测量偏移；偏移未知时先测量并在结果到达后定位。 */
  select: (index: number) => void
  /** 滚动事件：记录位置并反选。 */
  handleScroll: (scrollTop: number) => void
  dispose: () => void
  offsets: () => readonly number[] | null
}

/**
 * 页面锚点控制器。每次测量取一个代次：新请求、dispose 之后返回的旧结果都不能写回，
 * 覆盖首屏测量、返回页面重测和点击定位之间的竞态。
 */
export function createSidebarAnchor(options: SidebarAnchorOptions): SidebarAnchorController {
  const threshold = options.threshold ?? SIDEBAR_ANCHOR_THRESHOLD
  const initialIndex = options.initialIndex ?? 0
  let generation = 0
  let disposed = false
  let requested = false
  let offsets: number[] | null = null
  let pendingSelect: number | null = null
  let currentScrollTop = 0
  let initialApplied = false

  function measure(scrollTop?: number, initial = false) {
    if (disposed) return
    if (scrollTop !== undefined) currentScrollTop = normalizeScrollTop(scrollTop)
    const ticket = ++generation
    requested = true
    options.read(currentScrollTop, (next) => {
      // 过期请求（包括返回页面后更晚到达的首屏测量）不能覆盖当前状态。
      if (disposed || ticket !== generation) return
      requested = false
      offsets = next
      options.setOffsets?.(next)
      if (!next) return
      if (pendingSelect !== null) {
        const target = next[pendingSelect]
        pendingSelect = null
        if (target !== undefined) options.setScrollTop(target)
        return
      }
      if (initial && !initialApplied) {
        initialApplied = true
        const target = next[initialIndex]
        if (target !== undefined) options.setScrollTop(target)
      }
    })
  }

  function select(index: number) {
    if (disposed || !Number.isInteger(index) || index < 0) return
    options.setActive(index)
    if (offsets) {
      const target = offsets[index]
      if (target !== undefined) {
        options.setScrollTop(target)
        return
      }
    }
    pendingSelect = index
    if (!requested) measure(currentScrollTop)
  }

  function handleScroll(scrollTop: number) {
    if (disposed) return
    currentScrollTop = normalizeScrollTop(scrollTop)
    if (!offsets) return
    const index = resolveSidebarAnchorIndex(offsets, currentScrollTop, threshold)
    if (index >= 0) options.setActive(index)
  }

  function dispose() {
    disposed = true
    generation++
    requested = false
    offsets = null
    pendingSelect = null
  }

  return { measure, select, handleScroll, dispose, offsets: () => offsets }
}

interface SidebarAnchorQueryNode {
  boundingClientRect: () => SidebarAnchorQuery
}

interface SidebarAnchorQuery {
  in: (scope: unknown) => SidebarAnchorQuery
  select: (selector: string) => SidebarAnchorQueryNode
  selectAll: (selector: string) => SidebarAnchorQueryNode
  exec: (done: (result: unknown) => void) => void
}

declare const uni: { createSelectorQuery?: () => SidebarAnchorQuery }

/**
 * 同一次查询读取滚动容器与全部分类；把结果交给纯函数换算。
 * 页面内传入 scope=null 时使用当前页面作用域；组件内可传 proxy 走 `.in()`。
 * 平台缺少 createSelectorQuery、查询抛错或返回结构不符时回调 null，不伪造偏移。
 */
export function readSidebarAnchorOffsets(
  scope: unknown | null,
  containerSelector: string,
  itemSelector: string,
  scrollTop: number,
  done: (offsets: number[] | null) => void
): void {
  try {
    const factory = typeof uni === 'undefined' ? undefined : uni.createSelectorQuery
    if (typeof factory !== 'function') {
      done(null)
      return
    }
    const query = scope === null || scope === undefined ? factory() : factory().in(scope)
    query.select(containerSelector).boundingClientRect()
    query.selectAll(itemSelector).boundingClientRect()
    query.exec((result) => {
      if (!Array.isArray(result) || result.length < 2) {
        done(null)
        return
      }
      const container = result[0] as SidebarAnchorRect | null
      const rects = result[1] as (SidebarAnchorRect | null)[] | null
      done(Array.isArray(rects) ? resolveSidebarAnchorOffsets(container, rects, scrollTop) : null)
    })
  } catch {
    done(null)
  }
}
