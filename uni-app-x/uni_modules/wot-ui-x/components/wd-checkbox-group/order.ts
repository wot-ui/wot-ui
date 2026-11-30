/**
 * CheckboxGroup 的公开元素视图与顺序校验。
 * 只读取 id 与已渲染 children，不访问 Vue 实例或私有字段；App 的元素树读取由条件编译隔离，
 * 非 App 平台改用同目录的 order-vnode.ts。顺序只服务于 toggleAll 的数组输出与末项间距，
 * 普通选择始终按 name 身份，与位置无关。
 */
export interface CheckboxElement {
  id?: string
  children: ArrayLike<CheckboxElement>
  getAttribute?: (name: string) => unknown
}

/** 顺序失败原因；调用方必须明确降级，不能把注册顺序冒充渲染顺序。 */
export type CheckboxOrderFailure = 'query-failed' | 'duplicate-id' | 'incomplete'

export interface CheckboxOrderResult {
  ids: readonly string[] | null
  failure?: CheckboxOrderFailure
}

/** 深度优先读取已渲染元素 id，包含零尺寸或隐藏锚点，不依赖几何尺寸。 */
export function readElementOrder(root: CheckboxElement | null): string[] | null {
  if (!root) return null
  const rootChildren = root.children
  if (!rootChildren) return null
  const ids: string[] = []
  function visit(node: CheckboxElement, knownChildren?: ArrayLike<CheckboxElement>) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    // 原生 children getter 会桥接并生成子集合；只在本次遍历中读取一次。
    const children = knownChildren ?? node.children
    if (!children) return
    for (let index = 0; index < children.length; index++) visit(children[index])
  }
  visit(root, rootChildren)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本组注册成员。
 * - 只接受已注册 id，嵌套组的后代不会误归外层；
 * - 重复 id、缺失成员、查询为空都判为失败并返回原因，不把注册顺序或上次成功快照当作成功结果。
 */
export function alignOrder(ids: readonly string[] | null, registered: readonly string[]): CheckboxOrderResult {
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
