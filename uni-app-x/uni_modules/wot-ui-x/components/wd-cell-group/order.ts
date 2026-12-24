/**
 * CellGroup 的公开元素视图：只读取 id 与已渲染 children，不访问 Vue 实例或私有字段。
 * 仅用于 App 分支的元素树顺序；其他平台由条件编译隔离。
 */
export interface CellElement {
  id?: string
  children: ArrayLike<CellElement>
  getAttribute?: (name: string) => unknown
}

/** 深度优先读取已渲染元素 id，包含隐藏节点，不依赖几何尺寸。 */
export function readElementOrder(root: CellElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: CellElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i]
      if (child) visit(child)
    }
  }
  visit(root)
  return ids
}
