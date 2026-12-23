import {
  provide,
  reactive,
  getCurrentInstance,
  type VNode,
  type InjectionKey,
  type VNodeNormalizedChildren,
  type ComponentPublicInstance,
  type ComponentInternalInstance
} from 'vue'

function isVNode(value: any): value is VNode {
  return value ? value.__v_isVNode === true : false
}

export function flattenVNodes(children: VNode) {
  const result: VNode[] = []

  const traverse = (children: VNode | VNodeNormalizedChildren) => {
    const vNode = Array.isArray(children) ? children : [children]
    vNode.forEach((child) => {
      if (Array.isArray(child)) {
        traverse(child)
      } else if (isVNode(child) && child.component?.subTree) {
        result.push(child)
        traverse(child.component.subTree)
      } else if (isVNode(child) && Array.isArray(child.children)) {
        traverse(child.children)
      } else if (isVNode(child)) {
        result.push(child)
      }
    })
  }

  traverse(children)

  return result
}

const findVNodeIndex = (vnodes: VNode[], vnodeIndexMap: Map<VNode, number>, vnode: VNode) => {
  const index = vnodeIndexMap.get(vnode)
  if (index !== undefined) return index
  if (vnode.key === undefined || vnode.key === null) return -1
  return vnodes.findIndex((item) => item.type === vnode.type && item.key === vnode.key)
}

export function sortChildren(
  parent: ComponentInternalInstance,
  publicChildren: ComponentPublicInstance[],
  internalChildren: ComponentInternalInstance[]
) {
  const vnodes = parent && parent.subTree && parent.subTree.children ? flattenVNodes(parent.subTree) : []
  // 小程序等平台没有 vnode，internalChildren 保持注册顺序
  if (vnodes.length) {
    // 排序前一次性算好位置，避免在比较函数中反复线性查找
    const vnodeIndexMap = new Map<VNode, number>()
    vnodes.forEach((vnode, index) => {
      if (!vnodeIndexMap.has(vnode)) vnodeIndexMap.set(vnode, index)
    })
    const internalIndexMap = new Map<number, number>()
    internalChildren.forEach((child) => {
      internalIndexMap.set(child.uid, findVNodeIndex(vnodes, vnodeIndexMap, child.vnode))
    })
    internalChildren.sort((a, b) => internalIndexMap.get(a.uid)! - internalIndexMap.get(b.uid)!)
  }

  // 两组顺序已对齐时无需排序
  if (publicChildren.every((child, index) => child.$.uid === internalChildren[index]?.uid)) return

  const publicIndexMap = new Map<number, number>()
  internalChildren.forEach((child, index) => {
    publicIndexMap.set(child.uid, index)
  })
  publicChildren.sort((a, b) => (publicIndexMap.get(a.$.uid) ?? -1) - (publicIndexMap.get(b.$.uid) ?? -1))
}

export function useChildren<
  // eslint-disable-next-line
  Child extends ComponentPublicInstance = ComponentPublicInstance<{}, any>,
  ProvideValue = never
>(key: InjectionKey<ProvideValue>) {
  const publicChildren: Child[] = reactive([])
  const internalChildren: ComponentInternalInstance[] = reactive([])
  const parent = getCurrentInstance()!

  const linkChildren = (value?: ProvideValue) => {
    const link = (child: ComponentInternalInstance) => {
      if (child.proxy) {
        if (internalChildren.indexOf(child) === -1) {
          internalChildren.push(child)
          publicChildren.push(child.proxy as Child)
          sortChildren(parent, publicChildren, internalChildren)
        }
      }
    }

    const unlink = (child: ComponentInternalInstance) => {
      const index = internalChildren.indexOf(child)
      publicChildren.splice(index, 1)
      internalChildren.splice(index, 1)
    }

    provide(
      key,
      Object.assign(
        {
          link,
          unlink,
          children: publicChildren,
          internalChildren
        },
        value
      )
    )
  }

  return {
    children: publicChildren,
    linkChildren
  }
}
