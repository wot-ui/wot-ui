import type { SidebarValue } from './types'

/**
 * Sidebar 的公开元素视图与顺序校验。
 * 只读取 id 与已渲染 children，不访问 Vue 实例或私有字段；App 的元素树读取由条件编译隔离，
 * 非 App 平台改用同目录的 order-vnode.ts。
 */
export interface SidebarElement {
  id?: string
  children: ArrayLike<SidebarElement>
  getAttribute?: (name: string) => unknown
}

/** 顺序失败原因；调用方据此把邻接样式标为不可用，不能悄悄回落到注册顺序。 */
export type SidebarOrderFailure = 'query-failed' | 'duplicate-id' | 'incomplete'

export interface SidebarOrderResult {
  ids: readonly string[] | null
  failure?: SidebarOrderFailure
}

/** 深度优先读取已渲染元素 id，包含零尺寸或隐藏锚点，不依赖几何尺寸。 */
export function readElementOrder(root: SidebarElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: SidebarElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let index = 0; index < node.children.length; index++) visit(node.children[index])
  }
  visit(root)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本 Sidebar 的注册成员。
 * - 只接受已注册 id，嵌套 Sidebar 的后代不会误归外层；
 * - 重复 id、缺失成员、查询为空都判为失败并返回原因，不把注册顺序或上次成功快照当作成功结果。
 */
export function alignOrder(ids: readonly string[] | null, registered: readonly string[]): SidebarOrderResult {
  if (!ids) return { ids: null, failure: 'query-failed' }
  const known = new Set(registered)
  const seen = new Set<string>()
  const own: string[] = []
  for (const id of ids) {
    if (!known.has(id)) continue
    if (seen.has(id)) return { ids: null, failure: 'duplicate-id' }
    seen.add(id)
    own.push(id)
  }
  if (own.length !== registered.length) return { ids: null, failure: 'incomplete' }
  return { ids: own }
}

/**
 * 选中身份只按 value 严格相等，不用注册或渲染位置。
 * 重复 value 时取顺序中的第一项，与旧版 `findIndex` 一致；没有匹配返回 -1。
 */
export function resolveActiveIndex(order: readonly string[], values: ReadonlyMap<string, SidebarValue>, modelValue: SidebarValue): number {
  for (let index = 0; index < order.length; index++) {
    const value = values.get(order[index])
    if (value === modelValue) return index
  }
  return -1
}

export interface SidebarAdjacency {
  /** 当前成员在有效顺序中的位置；顺序不可用或成员未注册时为 -1。 */
  position: number
  /** 是否为选中项前一项：右下圆角。 */
  prefix: boolean
  /** 是否为选中项后一项：右上圆角。 */
  suffix: boolean
}

/**
 * 邻接圆角只读取有效顺序。
 * 选中项不存在（activeIndex < 0）或成员位置未知（position < 0）时不输出任何圆角，
 * 修正旧版 `currentIndex === activeIndex + 1` 在 activeIndex=-1 时误给首项 suffix 的缺陷。
 */
export function resolveAdjacency(order: readonly string[], activeIndex: number, id: string): SidebarAdjacency {
  const position = order.indexOf(id)
  const hasActive = activeIndex >= 0 && activeIndex < order.length
  const known = position >= 0
  return {
    position,
    prefix: known && hasActive && position === activeIndex - 1,
    suffix: known && hasActive && position === activeIndex + 1
  }
}
