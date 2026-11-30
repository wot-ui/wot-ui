/**
 * DropMenu 的公开元素视图与顺序校验。
 * 只读取已渲染节点的 id 和 children，不访问 Vue 实例、私有字段或虚拟节点。
 * App 的元素树读取由条件编译隔离；非 App 使用同目录 order-vnode.ts 的只读适配器。
 */
export interface DropMenuElement {
  id?: string
  children: ArrayLike<DropMenuElement>
  getAttribute?: (name: string) => unknown
}

/** 顺序失败原因；调用方必须显式失败，不能悄悄回落到注册顺序。 */
export type DropMenuOrderFailure = 'query-failed' | 'duplicate-id' | 'incomplete'

export interface DropMenuOrderResult {
  ids: readonly string[] | null
  failure?: DropMenuOrderFailure
}

/** 深度优先读取已渲染元素 id，包含零尺寸或隐藏锚点，不依赖几何尺寸。 */
export function readElementOrder(root: DropMenuElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: DropMenuElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let index = 0; index < node.children.length; index++) visit(node.children[index])
  }
  visit(root)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本菜单的注册成员。
 * - 只接受已注册 id，嵌套 DropMenu 的后代不会误归外层；
 * - 重复 id、缺失成员、查询为空都判为失败并返回原因，不把注册顺序或上次成功快照当作成功结果。
 */
export function alignOrder(ids: readonly string[] | null, registered: readonly string[]): DropMenuOrderResult {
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
