/**
 * IndexBar 的公开元素视图与顺序校验。
 *
 * 只读取 id 与已渲染 children，不访问 Vue 实例或私有字段；App 的元素树读取由
 * 条件编译隔离，非 App 平台改用同目录的 order-vnode.ts，微信使用注册顺序。
 */
export interface IndexBarElement {
  id?: string
  children: ArrayLike<IndexBarElement>
  getAttribute?: (name: string) => unknown
}

/** 顺序失败原因；调用方据此把侧栏与定位标为不可用，不能悄悄回落到注册顺序。 */
export type IndexBarOrderFailure = 'query-failed' | 'duplicate-id' | 'incomplete'

export interface IndexBarOrderResult {
  ids: readonly string[] | null
  failure?: IndexBarOrderFailure
}

/** 深度优先读取已渲染元素 id，包含零尺寸或隐藏锚点，不依赖几何尺寸。 */
export function readElementOrder(root: IndexBarElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: IndexBarElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let index = 0; index < node.children.length; index++) visit(node.children[index])
  }
  visit(root)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本 IndexBar 的注册成员。
 * - 只接受已注册 id，嵌套 IndexBar 的后代不会误归外层；
 * - 重复 id、缺失成员、查询为空都判为失败并返回原因；
 * - 空成员集合返回空顺序，不伪造查询结果。
 */
export function alignIndexBarOrder(ids: readonly string[] | null, registered: readonly string[]): IndexBarOrderResult {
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

/** 同一有效顺序快照不重复提交，避免父级更新触发无意义的重新测量。 */
export function sameIndexBarIds(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index])
}
