import type { TabbarValue } from './types'

/**
 * Tabbar 的公开元素视图与顺序校验。
 * 只读取 id 与已渲染 children，不访问 Vue 实例或私有字段；App 的元素树读取由条件编译隔离，
 * 非 App 平台改用同目录的 order-vnode.ts。
 */
export interface TabbarElement {
  id?: string
  children: ArrayLike<TabbarElement>
  getAttribute?: (name: string) => unknown
}

/** 顺序失败原因；调用方据此把无名子项标为不可用，不能悄悄回落到注册顺序。 */
export type TabbarOrderFailure = 'query-failed' | 'duplicate-id' | 'incomplete'

export interface TabbarOrderResult {
  ids: readonly string[] | null
  failure?: TabbarOrderFailure
}

/** 深度优先读取已渲染元素 id，包含零尺寸或隐藏锚点，不依赖几何尺寸。 */
export function readElementOrder(root: TabbarElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: TabbarElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let index = 0; index < node.children.length; index++) visit(node.children[index])
  }
  visit(root)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本 Tabbar 的注册成员。
 * - 只接受已注册 id，嵌套 Tabbar 的后代不会误归外层；
 * - 重复 id、缺失成员、查询为空都判为失败并返回原因，不把注册顺序或上次成功快照当作成功结果。
 */
export function alignOrder(ids: readonly string[] | null, registered: readonly string[]): TabbarOrderResult {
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
 * 子项在顺序中的位置；顺序未就绪、成员未注册或不在顺序里都返回 -1。
 * 调用方必须先确认 orderState === 'ready'，不能把 -1 当作“第 0 个”。
 */
export function resolveTabbarIndex(order: readonly string[], id: string): number {
  return order.indexOf(id)
}

/**
 * 解析子项的目标值：显式 name（含 0、''）优先，否则使用当前顺序中的索引。
 * 没有 name 且索引不可用时返回 undefined，由调用方明确处理，不猜 0。
 */
export function resolveTabbarValue(order: readonly string[], id: string, name: TabbarValue | undefined): TabbarValue | undefined {
  if (name !== undefined) return name
  const index = resolveTabbarIndex(order, id)
  return index >= 0 ? index : undefined
}
