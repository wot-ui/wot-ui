/**
 * AvatarGroup 的公开元素视图：只读取 id 与已渲染 children，不访问 Vue 实例或私有字段。
 * 仅用于 App 分支的元素树顺序；其他平台由条件编译隔离。
 */
export interface AvatarGroupElement {
  id?: string
  children: ArrayLike<AvatarGroupElement>
  getAttribute?: (name: string) => unknown
}

/** 深度优先读取已渲染元素 id，包含零尺寸隐藏锚点，不依赖几何尺寸。 */
export function readElementOrder(root: AvatarGroupElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: AvatarGroupElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let i = 0; i < node.children.length; i++) visit(node.children[i])
  }
  visit(root)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本组注册成员。
 * - 只接受已注册 id，嵌套头像组的成员不会误入外层顺序；
 * - 重复或缺失都视为不完整，返回 null 交给调用方明确降级，不把注册顺序当作成功结果。
 */
export function alignOrder(ids: readonly string[] | null, registered: readonly string[]): string[] | null {
  if (!ids) return null
  const known = new Set(registered)
  const seen = new Set<string>()
  const own: string[] = []
  for (const id of ids) {
    if (!known.has(id)) continue
    // 同一成员在树中出现两次说明顺序来源自相矛盾，不能任选其一当作成功。
    if (seen.has(id)) return null
    seen.add(id)
    own.push(id)
  }
  return own.length === registered.length ? own : null
}
