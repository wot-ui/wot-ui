import type { ComponentInternalInstance, VNode } from 'vue'

/**
 * 使用 VDOM 的目标端排序候选。只读取已经渲染的树，不调用插槽函数或使用实例创建顺序。
 * subTree 属于 Vue 内部结构；此依赖必须隔离，不能进入 App 或 Web Vapor 编译依赖。
 */
export function readVNodeOrder(instance: ComponentInternalInstance | null): string[] | null {
  if (!instance?.subTree) return null
  const ids: string[] = []
  function visit(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    if (!value || typeof value !== 'object' || (value as { __v_isVNode?: boolean }).__v_isVNode !== true) return
    const node = value as VNode
    if (node.component) {
      // 穿过普通包装组件；仅遍历已渲染子树，不能把 slot 函数当作节点数组。
      visit(node.component.subTree)
      return
    }
    const id = node.props?.id
    if (typeof id === 'string' && id) ids.push(id)
    visit(node.children)
  }
  visit(instance.subTree)
  return ids
}
