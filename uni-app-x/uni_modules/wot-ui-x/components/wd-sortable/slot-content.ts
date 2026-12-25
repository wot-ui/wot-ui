import type { VNode } from 'vue'

const COMMENT_TYPE = Symbol.for('v-cmt')
const FRAGMENT_TYPE = Symbol.for('v-fgt')
const TEXT_TYPE = Symbol.for('v-txt')

function hasRenderableNode(node: unknown): boolean {
  if (!node || typeof node !== 'object' || (node as { __v_isVNode?: boolean }).__v_isVNode !== true) return false
  const vnode = node as VNode
  const type = vnode.type as symbol | string
  if (type === COMMENT_TYPE) return false
  if (type === TEXT_TYPE) return String(vnode.children ?? '').trim().length > 0
  if (type === FRAGMENT_TYPE) return Array.isArray(vnode.children) && vnode.children.some(hasRenderableNode)
  return true
}

/** MP-Weixin 的模板 fallback 会退化为全局 slot 判断，需要在行级检查真实 slot 返回值。 */
export function hasRenderableSlotContent(nodes: unknown): boolean {
  return Array.isArray(nodes) && nodes.some(hasRenderableNode)
}
