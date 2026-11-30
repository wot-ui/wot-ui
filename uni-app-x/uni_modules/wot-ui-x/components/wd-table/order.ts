/** Table 原型的公开节点视图；不读取 Vue 内部实例或虚拟节点。 */
export interface TableColumnElement {
  id?: string
  children: ArrayLike<TableColumnElement>
  getAttribute?: (name: string) => unknown
}

export type TableOrderReader = (done: (ids: string[] | null) => void) => void

export const TABLE_COLUMN_ID_PREFIX = 'wot-table-column-x-'

/**
 * App 按公开 children 深度优先遍历表体，只收集本表格列锚点的 id。
 * 命中列锚点后不再遍历单元格内容；嵌套表格由自己的表体独立查询。
 */
export function readElementOrder(root: TableColumnElement | null, prefix = TABLE_COLUMN_ID_PREFIX): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: TableColumnElement) {
    const id = node.id || node.getAttribute?.('id')
    if (typeof id === 'string' && id.indexOf(prefix) === 0) {
      ids.push(id)
      return
    }
    if (!node.children) return
    for (let index = 0; index < node.children.length; index++) visit(node.children[index])
  }
  visit(root)
  return ids
}
