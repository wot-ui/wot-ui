import { describe, expect, it } from 'vitest'
import type { ComponentInternalInstance, VNode } from 'vue'
import { alignIndexBarOrder, readElementOrder, sameIndexBarIds, type IndexBarElement } from '../uni_modules/wot-ui-x/components/wd-index-bar/order'
import { readVNodeOrder } from '../uni_modules/wot-ui-x/components/wd-index-bar/order-vnode'

describe('IndexBar 顺序：元素树与成员对齐', () => {
  it('深度优先读取已渲染 id，包含隐藏/包装层', () => {
    const tree: IndexBarElement = {
      id: 'root',
      children: [
        { id: 'a', children: [] },
        {
          id: 'wrapper',
          children: [
            { id: 'b', children: [] },
            { id: 'c', children: [] }
          ]
        }
      ]
    }
    expect(readElementOrder(tree)).toEqual(['root', 'a', 'wrapper', 'b', 'c'])
    expect(readElementOrder(null)).toBeNull()
  })

  it('只接受完整、唯一且属于本组的 id', () => {
    expect(alignIndexBarOrder(['x', 'a', 'b'], ['a', 'b'])).toEqual({ ids: ['a', 'b'] })
    expect(alignIndexBarOrder(null, ['a'])).toEqual({ ids: null, failure: 'query-failed' })
    expect(alignIndexBarOrder(['a', 'a', 'b'], ['a', 'b'])).toEqual({ ids: null, failure: 'duplicate-id' })
    expect(alignIndexBarOrder(['a'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
    expect(alignIndexBarOrder([], ['a'])).toEqual({ ids: null, failure: 'incomplete' })
    expect(alignIndexBarOrder([], [])).toEqual({ ids: [] })
  })

  it('同一顺序快照比较不依赖数组引用', () => {
    expect(sameIndexBarIds(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(sameIndexBarIds(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(sameIndexBarIds([], [])).toBe(true)
  })
})

describe('IndexBar 顺序：Web VNode 只读候选', () => {
  const leaf = (id: string) => ({ __v_isVNode: true, props: { id }, children: [] } as unknown as VNode)
  const shell = (subTree: VNode) => ({ __v_isVNode: true, props: {}, children: [], component: { subTree } } as unknown as VNode)

  it('穿过普通包装组件并保留渲染顺序', () => {
    const subTree = {
      __v_isVNode: true,
      props: { id: 'root' },
      children: [shell({ __v_isVNode: true, props: {}, children: [leaf('a'), leaf('b')] } as unknown as VNode), leaf('c')]
    } as unknown as VNode
    const instance = { subTree } as unknown as ComponentInternalInstance
    expect(readVNodeOrder(instance)).toEqual(['root', 'a', 'b', 'c'])
  })

  it('缺少已渲染子树时返回 null，不退化为注册顺序', () => {
    expect(readVNodeOrder(null)).toBeNull()
    expect(readVNodeOrder({ subTree: null } as unknown as ComponentInternalInstance)).toBeNull()
  })
})
