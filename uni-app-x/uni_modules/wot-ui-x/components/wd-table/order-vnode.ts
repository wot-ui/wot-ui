import type { ComponentInternalInstance, VNode } from 'vue'
import { TABLE_COLUMN_ID_PREFIX } from './order'

/**
 * 非 App 的 VDOM 顺序候选。只读取已经渲染的子树，不调用插槽函数或使用实例创建顺序。
 * subTree 属于 Vue 内部结构；此依赖必须隔离，不能进入 App Vapor 编译依赖。
 */
export function readVNodeOrder(instance: ComponentInternalInstance | null, prefix = TABLE_COLUMN_ID_PREFIX): string[] | null {
  if (!instance) return null
  const ids: string[] = []
  /** 收集一个已渲染节点子树里的列锚点，遇到组件边界继续向下。 */
  function collect(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach(collect)
      return
    }
    if (!value || typeof value !== 'object' || (value as { __v_isVNode?: boolean }).__v_isVNode !== true) return
    const node = value as VNode
    if (node.component) {
      collect(node.component.subTree)
      return
    }
    const id = node.props?.id
    if (typeof id === 'string' && id.indexOf(prefix) === 0) ids.push(id)
    collect(node.children)
  }
  /** 插槽子节点按父级最新渲染顺序展开；每个列组件只取它自己的根锚点。 */
  function collectSlot(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach(collectSlot)
      return
    }
    if (!value || typeof value !== 'object' || (value as { __v_isVNode?: boolean }).__v_isVNode !== true) return
    const node = value as VNode
    if (node.component) {
      collect(node.component.subTree)
      return
    }
    collectSlot(node.children)
  }
  /** 父级重排 slot 时表格自身可能未重渲染；优先读父级 subTree 中当前的 slot VNode 顺序。 */
  function findOwner(value: unknown): VNode | null {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = findOwner(item)
        if (found) return found
      }
      return null
    }
    if (!value || typeof value !== 'object' || (value as { __v_isVNode?: boolean }).__v_isVNode !== true) return null
    const node = value as VNode
    if (node.component === instance) return node
    if (node.component) return findOwner(node.component.subTree)
    return findOwner(node.children)
  }
  const selfChildren = (instance.vnode as VNode | null)?.children
  if (Array.isArray(selfChildren)) selfChildren.forEach(collectSlot)
  if (ids.length > 0) return ids
  const owner = findOwner(instance.parent?.subTree)
  if (owner && owner.children) {
    if (Array.isArray(owner.children)) owner.children.forEach(collectSlot)
    else collectSlot(owner.children)
  }
  if (ids.length > 0) return ids
  collect(instance.subTree)
  return ids
}
