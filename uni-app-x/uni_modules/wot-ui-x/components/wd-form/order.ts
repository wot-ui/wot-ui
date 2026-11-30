/**
 * Form 的公开元素视图与顺序校验。
 * 只读取 id 与已渲染 children，不访问 Vue 实例或私有字段；App 元素树读取由条件编译隔离，
 * 非 App 平台改用同目录 order-vnode.ts，微信使用注册顺序兼容基线。
 */
export interface FormItemElement {
  id?: string
  children: ArrayLike<FormItemElement>
  getAttribute?: (name: string) => unknown
}

/** 顺序失败原因；调用方必须明确降级，不能把注册顺序冒充已核实的渲染顺序。 */
export type FormOrderFailure = 'query-failed' | 'duplicate-id' | 'incomplete'

export interface FormOrderResult {
  ids: readonly string[] | null
  failure?: FormOrderFailure
}

/** 深度优先读取已渲染元素 id，包含零尺寸或 v-show 隐藏节点，不依赖几何尺寸。 */
export function readElementOrder(root: FormItemElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: FormItemElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let index = 0; index < node.children.length; index++) visit(node.children[index])
  }
  visit(root)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本表单已注册成员。
 * - 只接受本表单注册的 id，嵌套 Form 的后代不会误归外层；
 * - 重复 id、缺失成员、查询失败都返回原因，不把注册顺序或上次成功快照当作已核实顺序。
 */
export function alignOrder(ids: readonly string[] | null, registered: readonly string[]): FormOrderResult {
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
