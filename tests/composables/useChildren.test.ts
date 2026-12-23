import { flattenVNodes, sortChildren, useChildren } from '@/uni_modules/wot-ui/composables/useChildren'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onUnmounted,
  type ComponentInternalInstance,
  type ComponentPublicInstance,
  type InjectionKey,
  type PropType,
  type VNode
} from 'vue'

function createVNodeWithSubTree(subTree: VNode): VNode {
  const parent = h('div')
  // @ts-expect-error 模拟 component.subTree
  parent.component = { subTree }
  return parent
}

describe('flattenVNodes', () => {
  it('should return empty array if not a VNode', () => {
    const resultA = flattenVNodes(null as any)
    expect(resultA).toEqual([])

    const resultB = flattenVNodes([] as any)
    expect(resultB).toEqual([])
  })

  it('should flatten single-level VNodes', () => {
    const span = h('span')
    const root = h('div', [span])

    const resultA = flattenVNodes(span)
    expect(resultA).toEqual([span])

    const resultB = flattenVNodes(root)
    expect(resultB).toEqual([span])
  })

  it('Should flatten multiple VNodes in a single layer', () => {
    const child1 = h('span')
    const child2 = h('p')
    const root = h('div', [child1, child2])
    const result = flattenVNodes(root)
    expect(result).toEqual([child1, child2])
  })

  it('should flatten nested VNodes with children', () => {
    const child1 = h('span')
    const child2 = h('p')
    const nested = h('div', [child2])
    const root = h('div', [child1, nested])
    const result = flattenVNodes(root)
    expect(result).toEqual([child1, child2])
  })

  it('should include and traverse component.subTree', () => {
    const subChild = h('i')
    const subTree = h('div', [subChild])
    const compVNode = createVNodeWithSubTree(subTree)
    const root = h('div', [compVNode])
    const result = flattenVNodes(root)
    expect(result).toEqual([compVNode, subChild])
  })

  it('should handle top-level VNode with component.subTree', () => {
    const subChild = h('b')
    const subTree = h('section', [subChild])
    const top = h('div')
    // @ts-expect-error 模拟顶层 vnode 的 component.subTree
    top.component = { subTree }
    const result = flattenVNodes(top)
    expect(result).toEqual([top, subChild])
  })
})

function createChild(uid: number, vnode: VNode, onRead?: () => void) {
  const instance = { uid, vnode } as ComponentInternalInstance
  instance.proxy = {
    get $() {
      onRead?.()
      return instance
    }
  } as ComponentPublicInstance
  return instance
}

function createParent(vnodes?: VNode[]) {
  return { subTree: vnodes && h('div', vnodes) } as ComponentInternalInstance
}

describe('sortChildren', () => {
  it('should keep registration order without child VNodes', () => {
    const internalChildren = [3, 1, 2].map((uid) => createChild(uid, h('i')))
    const publicChildren = internalChildren.map((child) => child.proxy!)

    sortChildren(createParent(), publicChildren, internalChildren)

    expect(internalChildren.map((child) => child.uid)).toEqual([3, 1, 2])
    expect(publicChildren.map((child) => child.$.uid)).toEqual([3, 1, 2])
  })

  it('should align public children with internal children without child VNodes', () => {
    const [first, second, third] = [1, 2, 3].map((uid) => createChild(uid, h('i')))
    const internalChildren = [third, first, second]
    const publicChildren = [second, first, third].map((child) => child.proxy!)

    sortChildren(createParent(), publicChildren, internalChildren)

    expect(internalChildren.map((child) => child.uid)).toEqual([3, 1, 2])
    expect(publicChildren.map((child) => child.$.uid)).toEqual([3, 1, 2])
  })

  it('should align both lists with VNode order', () => {
    const vnodes = [h('i'), h('i'), h('i')]
    const [first, second, third] = vnodes.map((vnode, index) => createChild(index + 1, vnode))
    const internalChildren = [third, first, second]
    const publicChildren = [second, third, first].map((child) => child.proxy!)

    sortChildren(createParent(vnodes), publicChildren, internalChildren)

    expect(internalChildren.map((child) => child.uid)).toEqual([1, 2, 3])
    expect(publicChildren.map((child) => child.$.uid)).toEqual([1, 2, 3])
  })

  it('should distinguish children sharing the same key', () => {
    const vnodes = [h('b', { key: 'same' }), h('i', { key: 'same' }), h('i', { key: 'last' })]
    // 重新创建 VNode，使其按 type 和 key 匹配；uid 2、3 的 type 和 key 均相同
    const internalChildren = [
      createChild(4, h('i', { key: 'last' })),
      createChild(2, h('i', { key: 'same' })),
      createChild(3, h('i', { key: 'same' })),
      createChild(1, h('b', { key: 'same' }))
    ]
    const publicChildren = internalChildren.map((child) => child.proxy!).reverse()

    sortChildren(createParent(vnodes), publicChildren, internalChildren)

    expect(internalChildren.map((child) => child.uid)).toEqual([1, 2, 3, 4])
    expect(publicChildren.map((child) => child.$.uid)).toEqual([1, 2, 3, 4])
  })

  it.each([
    ['without', false],
    ['with', true]
  ])('should avoid quadratic public instance reads %s child VNodes', (_, hasVNodes) => {
    const count = 200
    let reads = 0
    const vnodes = Array.from({ length: count }, () => h('i'))
    const internalChildren = vnodes.map((vnode, uid) => createChild(uid, vnode, () => reads++))
    const publicChildren = internalChildren.map((child) => child.proxy!)

    sortChildren(createParent(hasVNodes ? vnodes : undefined), publicChildren, internalChildren)

    // 为 O(n log n) 的实现留出余量，逐项查找则约为 count * count 次
    expect(reads).toBeLessThan(count * 20)
  })
})

describe('useChildren', () => {
  it('should keep order when children are replaced and registered again', async () => {
    const key: InjectionKey<any> = Symbol('children')
    let getIds = (): number[] => []

    const Child = defineComponent({
      props: { id: Number },
      setup() {
        const instance = getCurrentInstance()!
        const { link, unlink } = inject(key)!
        link(instance)
        onUnmounted(() => unlink(instance))
        return () => h('i')
      }
    })
    const Parent = defineComponent({
      props: { ids: { type: Array as PropType<number[]>, required: true } },
      setup(props) {
        const { children, linkChildren } = useChildren(key)
        linkChildren()
        getIds = () => children.map((child) => child.$.props.id as number)
        return () =>
          h(
            'div',
            props.ids.map((id) => h(Child, { id, key: id }))
          )
      }
    })

    const wrapper = mount(Parent, { props: { ids: [1, 2, 3] } })
    expect(getIds()).toEqual([1, 2, 3])

    await wrapper.setProps({ ids: [1, 4, 3] })
    expect(getIds()).toEqual([1, 4, 3])

    await wrapper.setProps({ ids: [1, 3] })
    await wrapper.setProps({ ids: [2, 1, 3] })
    expect(getIds()).toEqual([2, 1, 3])

    wrapper.unmount()
  })
})
