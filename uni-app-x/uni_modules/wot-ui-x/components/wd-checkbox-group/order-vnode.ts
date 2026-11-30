import type { ComponentInternalInstance, VNode } from 'vue'

/**
 * CheckboxGroup 非 App 的只读 VNode 顺序候选，用于 Web 分支。
 * 只遍历已经渲染的子树，不主动调用插槽函数，也不读取 $.uid/$.exposed 等私有字段；
 * subTree 属于 Vue 内部结构，不作为共享底座，该依赖必须由条件编译隔离，不能进入 App Vapor 编译依赖。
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

/**
 * Web 的 uni-view 会独立更新插槽，纯 key 移动或普通包装组件自身更新时，Group 的 onUpdated 可能不触发。
 * 因此监听本组件已渲染 DOM 的 childList 变化，只用于通知重新读取 VNode；不观察样式，避免主题更新循环。
 * 该函数仅由 WEB 分支调用，卸载时必须停止观察。
 */
export function observeVNodeOrder(instance: ComponentInternalInstance | null, notify: () => void): () => void {
  const root = instance?.subTree?.el
  if (typeof Node === 'undefined' || !(root instanceof Node) || typeof MutationObserver === 'undefined') return () => {}
  const observer = new MutationObserver(() => notify())
  observer.observe(root, { childList: true, subtree: true })
  return () => observer.disconnect()
}
