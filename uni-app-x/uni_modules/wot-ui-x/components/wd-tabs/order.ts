/** Tabs 原型的公开节点视图；不读取 Vue 内部实例或虚拟节点。 */
export interface TabElement {
  id?: string
  children: ArrayLike<TabElement>
  getAttribute?: (name: string) => unknown
}
export type TabOrderReader = (done: (ids: string[] | null) => void) => void

/** App 与 Web Vapor 按公开 children 深度优先遍历，包含隐藏面板，顺序不依赖几何尺寸。 */
export function readElementOrder(root: TabElement | null): string[] | null {
  if (!root) return null
  const rootChildren = root.children
  if (!rootChildren) return null
  const ids: string[] = []
  function visit(node: TabElement, knownChildren?: ArrayLike<TabElement>) {
    const id = node.id || node.getAttribute?.('id')
    if (typeof id === 'string' && id) ids.push(id)
    // 原生 children getter 会桥接并生成子集合；只在本次遍历中读取一次。
    const children = knownChildren ?? node.children
    if (!children) return
    for (let i = 0; i < children.length; i++) visit(children[i])
  }
  visit(root, rootChildren)
  return ids
}
