import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdCheckboxGroup from '../uni_modules/wot-ui-x/components/wd-checkbox-group/wd-checkbox-group.vue'
import { alignOrder, readElementOrder, type CheckboxElement } from '../uni_modules/wot-ui-x/components/wd-checkbox-group/order'
import type { CheckboxGroupInstance } from '../uni_modules/wot-ui-x/components/wd-checkbox-group/types'

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信按注册顺序兼容基线；App/Web 读实际元素树/VNode 顺序。 */
const registrationOrder = platform === 'mp-weixin'
/** 只有 App/Web 分支存在“查询失败必须明确不可用”的契约。 */
const queryStrategy = platform === 'app' || platform === 'h5'

const probe = vi.hoisted(() => ({
  element: null as null | (() => string[] | null),
  vnode: null as null | (() => string[] | null),
  calls: 0
}))

vi.mock('../uni_modules/wot-ui-x/components/wd-checkbox-group/order', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-checkbox-group/order')>()
  return {
    ...actual,
    readElementOrder: (root: CheckboxElement | null) => {
      probe.calls++
      return probe.element ? probe.element() : actual.readElementOrder(root)
    }
  }
})

vi.mock('../uni_modules/wot-ui-x/components/wd-checkbox-group/order-vnode', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-checkbox-group/order-vnode')>()
  return {
    ...actual,
    readVNodeOrder: (instance: Parameters<typeof actual.readVNodeOrder>[0]) => {
      probe.calls++
      return probe.vnode ? probe.vnode() : actual.readVNodeOrder(instance)
    }
  }
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function groupVm(wrapper: ReturnType<typeof mount>) {
  return wrapper.findComponent(WdCheckboxGroup).vm as unknown as CheckboxGroupInstance
}

async function toggleAllChecked(wrapper: ReturnType<typeof mount>) {
  groupVm(wrapper).toggleAll({ checked: true })
  await flush(6)
}

interface Item {
  id: string
  name: number
}

function mountKeyed(items: Item[]) {
  const Host = {
    components: { WdCheckbox, WdCheckboxGroup },
    data: () => ({ model: [] as number[], items }),
    template: `
      <wd-checkbox-group ref="group" v-model="model">
        <wd-checkbox v-for="item in items" :key="item.id" :name="item.name">{{ item.name }}</wd-checkbox>
      </wd-checkbox-group>
    `
  }
  return mount(Host)
}

function modelOf(wrapper: ReturnType<typeof mount>): number[] {
  return (wrapper.vm as unknown as { model: number[] }).model
}

function idsOf(wrapper: ReturnType<typeof mount>): string[] {
  return wrapper.findAll('.wd-checkbox').map((node) => node.attributes('id') as string)
}

describe('CheckboxGroup 顺序工具', () => {
  it('readElementOrder 深度优先读取 id/getAttribute，空根返回 null', () => {
    const tree: CheckboxElement = {
      id: 'group',
      children: [
        { id: 'a', children: [] },
        {
          id: '',
          children: [{ getAttribute: (name: string) => (name === 'id' ? 'b' : null), children: [] }]
        }
      ]
    }
    expect(readElementOrder(tree)).toEqual(['group', 'a', 'b'])
    expect(readElementOrder(null)).toBeNull()
    expect(readElementOrder({ children: [] } as unknown as CheckboxElement)).toEqual([])
  })

  it('alignOrder 只接受本组注册 id，并区分三类失败', () => {
    expect(alignOrder(['b', 'a'], ['a', 'b'])).toEqual({ ids: ['b', 'a'] })
    expect(alignOrder(['x', 'a'], ['a'])).toEqual({ ids: ['a'] })
    expect(alignOrder(null, ['a'])).toEqual({ ids: null, failure: 'query-failed' })
    expect(alignOrder(['a', 'a'], ['a'])).toEqual({ ids: null, failure: 'duplicate-id' })
    expect(alignOrder(['a'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
  })
})

describe('CheckboxGroup.toggleAll 输出顺序（契约测试，不证明原生渲染）', () => {
  it('声明顺序初始输出按子项顺序', async () => {
    const wrapper = mountKeyed([
      { id: 'a', name: 1 },
      { id: 'b', name: 2 },
      { id: 'c', name: 3 }
    ])
    await flush()
    await toggleAllChecked(wrapper)
    expect(modelOf(wrapper)).toEqual([1, 2, 3])
  })

  it('仅移动已有 key：微信保持注册顺序，App/Web 跟随实际渲染顺序', async () => {
    const wrapper = mountKeyed([
      { id: 'a', name: 1 },
      { id: 'b', name: 2 },
      { id: 'c', name: 3 }
    ])
    await flush()
    await wrapper.setData({
      items: [
        { id: 'c', name: 3 },
        { id: 'a', name: 1 },
        { id: 'b', name: 2 }
      ]
    })
    await flush()
    await toggleAllChecked(wrapper)
    expect(modelOf(wrapper)).toEqual(registrationOrder ? [1, 2, 3] : [3, 1, 2])
  })

  it('中间插入新 key：新成员追加到注册顺序末尾，渲染顺序按实际位置', async () => {
    const wrapper = mountKeyed([
      { id: 'a', name: 1 },
      { id: 'b', name: 2 },
      { id: 'c', name: 3 }
    ])
    await flush()
    await wrapper.setData({
      items: [
        { id: 'a', name: 1 },
        { id: 'd', name: 4 },
        { id: 'b', name: 2 },
        { id: 'c', name: 3 }
      ]
    })
    await flush()
    await toggleAllChecked(wrapper)
    expect(modelOf(wrapper)).toEqual(registrationOrder ? [1, 2, 3, 4] : [1, 4, 2, 3])
  })

  it('删除成员后注册顺序同步移除', async () => {
    const wrapper = mountKeyed([
      { id: 'a', name: 1 },
      { id: 'b', name: 2 },
      { id: 'c', name: 3 }
    ])
    await flush()
    await wrapper.setData({
      items: [
        { id: 'a', name: 1 },
        { id: 'c', name: 3 }
      ]
    })
    await flush()
    await toggleAllChecked(wrapper)
    expect(modelOf(wrapper)).toEqual([1, 3])
  })

  it('查询失败时明确回退注册顺序并只告警一次，不冒充渲染顺序', async () => {
    if (!queryStrategy) return
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    probe.element = () => null
    probe.vnode = () => null

    const wrapper = mountKeyed([
      { id: 'a', name: 1 },
      { id: 'b', name: 2 },
      { id: 'c', name: 3 }
    ])
    await flush(20)
    // DOM 顺序是 c,a,b，注册顺序仍是 a,b,c；失败后必须输出注册顺序而不是猜测。
    await wrapper.setData({
      items: [
        { id: 'c', name: 3 },
        { id: 'a', name: 1 },
        { id: 'b', name: 2 }
      ]
    })
    await flush(20)
    await toggleAllChecked(wrapper)
    expect(modelOf(wrapper)).toEqual([1, 2, 3])
    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages.some((message) => message.includes('顺序不可用'))).toBe(true)
    expect(messages.some((message) => message.includes('不代表已核实渲染顺序'))).toBe(true)

    const warnCount = warn.mock.calls.length
    await toggleAllChecked(wrapper)
    expect(warn.mock.calls.length).toBe(warnCount)

    probe.element = null
    probe.vnode = null
    warn.mockRestore()
  })

  it('重复 id / 不完整结果判为不可用，不会静默采用部分顺序', async () => {
    if (!queryStrategy) return
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountKeyed([
      { id: 'a', name: 1 },
      { id: 'b', name: 2 },
      { id: 'c', name: 3 }
    ])
    await flush()
    const ids = idsOf(wrapper)
    probe.element = () => [ids[1], ids[1], ids[0]]
    probe.vnode = () => [ids[1], ids[1], ids[0]]
    await wrapper.setData({
      items: [
        { id: 'c', name: 3 },
        { id: 'a', name: 1 },
        { id: 'b', name: 2 }
      ]
    })
    await flush(20)
    await toggleAllChecked(wrapper)
    expect(warn.mock.calls.map((call) => String(call[0])).some((message) => message.includes('重复 id'))).toBe(true)

    // 先恢复一次完整查询，让不可用状态与一次性告警复位。
    warn.mockClear()
    probe.element = null
    probe.vnode = null
    await wrapper.setData({
      items: [
        { id: 'a', name: 1 },
        { id: 'b', name: 2 },
        { id: 'c', name: 3 }
      ]
    })
    await flush(20)
    expect(warn).not.toHaveBeenCalled()

    probe.element = () => [ids[0]]
    probe.vnode = () => [ids[0]]
    await wrapper.setData({
      items: [
        { id: 'a', name: 1 },
        { id: 'c', name: 3 },
        { id: 'b', name: 2 }
      ]
    })
    await flush(20)
    await toggleAllChecked(wrapper)
    expect(warn.mock.calls.map((call) => String(call[0])).some((message) => message.includes('只返回部分已注册成员'))).toBe(true)

    probe.element = null
    probe.vnode = null
    warn.mockRestore()
  })
})
