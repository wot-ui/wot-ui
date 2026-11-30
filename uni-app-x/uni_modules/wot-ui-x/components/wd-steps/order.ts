/**
 * Steps 的公开元素视图与顺序校验。
 * 只读取 id 与已渲染 children，不访问 Vue 实例或私有字段；App 的元素树读取由条件编译隔离，
 * 非 App 平台改用同目录的 order-vnode.ts。
 */
export interface StepElement {
  id?: string
  children: ArrayLike<StepElement>
  getAttribute?: (name: string) => unknown
}

/** 顺序失败原因，用于给出可定位的告警；调用方据此把顺序标为不可用，不能悄悄回落。 */
export type StepsOrderFailure = 'query-failed' | 'duplicate-id' | 'incomplete'

export interface StepsOrderResult {
  ids: readonly string[] | null
  failure?: StepsOrderFailure
}

/** 深度优先读取已渲染元素 id，包含零尺寸或隐藏锚点，不依赖几何尺寸。 */
export function readElementOrder(root: StepElement | null): string[] | null {
  if (!root || !root.children) return null
  const ids: string[] = []
  function visit(node: StepElement) {
    const id = node.id || (node.getAttribute?.('id') as string | undefined)
    if (typeof id === 'string' && id) ids.push(id)
    if (!node.children) return
    for (let i = 0; i < node.children.length; i++) visit(node.children[i])
  }
  visit(root)
  return ids
}

/**
 * 把元素树/VNode 顺序对齐到本 Steps 的注册成员。
 * - 只接受已注册 id，嵌套 Steps 的后代不会误归外层；
 * - 重复 id、缺失成员、查询为空都判为失败并返回原因，不把注册顺序或上次成功快照当作成功结果。
 */
export function alignOrder(ids: readonly string[] | null, registered: readonly string[]): StepsOrderResult {
  if (!ids) return { ids: null, failure: 'query-failed' }
  const known = new Set(registered)
  const seen = new Set<string>()
  const own: string[] = []
  for (const id of ids) {
    if (!known.has(id)) continue
    // 同一成员在树中出现两次说明顺序来源自相矛盾，不能任选其一当作成功。
    if (seen.has(id)) return { ids: null, failure: 'duplicate-id' }
    seen.add(id)
    own.push(id)
  }
  if (own.length !== registered.length) return { ids: null, failure: 'incomplete' }
  return { ids: own }
}
