import type { ComponentInternalInstance, VNode } from 'vue'

/**
 * CellGroup 非 App 的只读 VNode 顺序候选，用于 Web 分支。
 * 只遍历已经渲染的子树，不调用插槽函数、不读取实例私有字段，也不作为共享底座；
 * 该依赖必须由条件编译隔离，不能进入 App Vapor 编译依赖。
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
      // 穿过普通包装组件，只读取已经渲染的子树。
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
