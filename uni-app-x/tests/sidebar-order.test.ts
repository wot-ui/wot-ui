import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSidebar from '../uni_modules/wot-ui-x/components/wd-sidebar/wd-sidebar.vue'
import WdSidebarItem from '../uni_modules/wot-ui-x/components/wd-sidebar-item/wd-sidebar-item.vue'
import {
  alignOrder,
  readElementOrder,
  resolveActiveIndex,
  resolveAdjacency,
  type SidebarElement
} from '../uni_modules/wot-ui-x/components/wd-sidebar/order'

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信按声明的注册顺序；App/Web 按实际查询到的元素树/VNode 顺序。 */
const registrationOrder = platform === 'mp-weixin'
/** 只有 App/Web 分支存在“查询失败必须明确不可用”的契约；微信不使用查询。 */
const queryStrategy = platform === 'app' || platform === 'h5'

const probe = vi.hoisted(() => ({ element: null as null | (() => string[] | null), vnode: null as null | (() => string[] | null), calls: 0 }))

vi.mock('../uni_modules/wot-ui-x/components/wd-sidebar/order', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-sidebar/order')>()
  return {
    ...actual,
    readElementOrder: (root: SidebarElement | null) => {
      probe.calls++
      return probe.element ? probe.element() : actual.readElementOrder(root)
    }
  }
})

vi.mock('../uni_modules/wot-ui-x/components/wd-sidebar/order-vnode', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-sidebar/order-vnode')>()
  return {
    ...actual,
    readVNodeOrder: (instance: Parameters<typeof actual.readVNodeOrder>[0]) => {
      probe.calls++
      return probe.vnode ? probe.vnode() : actual.readVNodeOrder(instance)
    }
  }
})

enableAutoUnmount(afterEach)

const values: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 }

async function flush() {
  for (let index = 0; index < 10; index++) await nextTick()
}

function mountList(ids: string[], modelValue: number | string = 1) {
  const items = ref(ids)
  const wrapper = mount(WdSidebar, {
    props: { modelValue },
    slots: {
      default: () => items.value.map((id) => h(WdSidebarItem, { key: id, value: values[id], label: id }))
    },
    global: { config: { warnHandler: () => {} } }
  })
  return { items, wrapper }
}

function states(wrapper: ReturnType<typeof mountList>['wrapper']) {
  const map: Record<string, { prefix: boolean; suffix: boolean; active: boolean }> = {}
  for (const item of wrapper.findAll('.wd-sidebar-item')) {
    map[item.text()] = {
      prefix: item.classes().includes('wd-sidebar-item--prefix'),
      suffix: item.classes().includes('wd-sidebar-item--suffix'),
      active: item.classes().includes('wd-sidebar-item--active')
    }
  }
  return map
}

beforeEach(() => {
  probe.element = null
  probe.vnode = null
  probe.calls = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Sidebar 顺序纯函数', () => {
  it('alignOrder 只接受完整、唯一且属于本组的 id', () => {
    expect(alignOrder(['a', 'b'], ['a', 'b'])).toEqual({ ids: ['a', 'b'] })
    expect(alignOrder(['x', 'a', 'b'], ['a', 'b'])).toEqual({ ids: ['a', 'b'] })
    expect(alignOrder(null, ['a'])).toEqual({ ids: null, failure: 'query-failed' })
    expect(alignOrder(['a', 'a'], ['a', 'b'])).toEqual({ ids: null, failure: 'duplicate-id' })
    expect(alignOrder(['a'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
    expect(alignOrder([], ['a'])).toEqual({ ids: null, failure: 'incomplete' })
    expect(alignOrder([], [])).toEqual({ ids: [] })
  })

  it('readElementOrder 深度优先读取已渲染 id', () => {
    const tree: SidebarElement = {
      id: 'root',
      children: [{ id: 'a', children: [] }, { children: [{ id: 'nested', children: [{ id: 'b', children: [] }] }] }, { id: '', children: [] }]
    }
    expect(readElementOrder(tree)).toEqual(['root', 'a', 'nested', 'b'])
    expect(readElementOrder(null)).toBeNull()
  })

  it('resolveActiveIndex 按 value 严格相等，重复值取第一个', () => {
    const map = new Map<string, number | string>([
      ['a', 0],
      ['b', '0'],
      ['c', 1]
    ])
    expect(resolveActiveIndex(['a', 'b', 'c'], map, 0)).toBe(0)
    expect(resolveActiveIndex(['a', 'b', 'c'], map, '0')).toBe(1)
    expect(resolveActiveIndex(['a', 'b', 'c'], map, 2)).toBe(-1)
    expect(resolveActiveIndex([], map, 0)).toBe(-1)

    const duplicate = new Map<string, number | string>([
      ['a', 1],
      ['b', 1]
    ])
    expect(resolveActiveIndex(['a', 'b'], duplicate, 1)).toBe(0)
  })

  it('resolveAdjacency 前后项圆角，未知成员/无选中项时全部停用', () => {
    expect(resolveAdjacency(['a', 'b', 'c'], 1, 'a')).toEqual({ position: 0, prefix: true, suffix: false })
    expect(resolveAdjacency(['a', 'b', 'c'], 1, 'b')).toEqual({ position: 1, prefix: false, suffix: false })
    expect(resolveAdjacency(['a', 'b', 'c'], 1, 'c')).toEqual({ position: 2, prefix: false, suffix: true })
    expect(resolveAdjacency(['a', 'b', 'c'], -1, 'a')).toEqual({ position: 0, prefix: false, suffix: false })
    expect(resolveAdjacency(['a', 'b', 'c'], 0, 'x')).toEqual({ position: -1, prefix: false, suffix: false })
    // 旧版缺陷回归：activeIndex=-1 时 currentIndex === activeIndex + 1 会误给首项 suffix。
    expect(resolveAdjacency([], -1, 'a').suffix).toBe(false)
    expect(resolveAdjacency(['a'], -1, 'a').prefix).toBe(false)
  })
})

describe('Sidebar 邻接圆角的平台顺序契约', () => {
  it('初始 A/B/C 选中 B：A 前置圆角、C 后置圆角', async () => {
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    expect(states(wrapper)).toEqual({
      A: { prefix: true, suffix: false, active: false },
      B: { prefix: false, suffix: false, active: true },
      C: { prefix: false, suffix: true, active: false }
    })
  })

  it('纯 key 重排后国内外顺序不同，但选中身份不变', async () => {
    const { items, wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    items.value = ['C', 'B', 'A']
    await flush()
    const current = states(wrapper)
    expect(current.B.active).toBe(true)
    if (registrationOrder) {
      expect(current.A).toMatchObject({ prefix: true, suffix: false })
      expect(current.C).toMatchObject({ prefix: false, suffix: true })
    } else {
      expect(current.C).toMatchObject({ prefix: true, suffix: false })
      expect(current.A).toMatchObject({ prefix: false, suffix: true })
    }
  })

  it('在选中项之后插入 D：微信仍按注册顺序给 C 圆角，App/Web 改给 D', async () => {
    const { items, wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    items.value = ['A', 'B', 'D', 'C']
    await flush()
    const current = states(wrapper)
    expect(current.A.prefix).toBe(true)
    if (registrationOrder) {
      expect(current.C.suffix).toBe(true)
      expect(current.D.suffix).toBe(false)
    } else {
      expect(current.D.suffix).toBe(true)
      expect(current.C.suffix).toBe(false)
    }
  })

  it('删除选中项后没有邻接圆角，选中身份也一并清除', async () => {
    const { items, wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    items.value = ['A', 'C']
    await flush()
    const current = states(wrapper)
    expect(current.A).toEqual({ prefix: false, suffix: false, active: false })
    expect(current.C).toEqual({ prefix: false, suffix: false, active: false })
  })

  it('条件卸载再恢复选中项：微信恢复项追加注册，App/Web 回到原渲染位置', async () => {
    const showB = ref(true)
    const wrapper = mount(WdSidebar, {
      props: { modelValue: 1 },
      slots: {
        default: () => [
          h(WdSidebarItem, { key: 'a', value: 0, label: 'A' }),
          showB.value ? h(WdSidebarItem, { key: 'b', value: 1, label: 'B' }) : null,
          h(WdSidebarItem, { key: 'c', value: 2, label: 'C' })
        ]
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    showB.value = false
    await flush()
    showB.value = true
    await flush()
    const current = states(wrapper)
    expect(current.B.active).toBe(true)
    if (registrationOrder) {
      expect(current.C.prefix).toBe(true)
      expect(current.A.prefix).toBe(false)
    } else {
      expect(current.A.prefix).toBe(true)
      expect(current.C.suffix).toBe(true)
    }
  })

  it('普通包装组件内删除成员时仍能刷新邻接', async () => {
    const ids = ref(['A', 'B', 'C'])
    const Wrapped = defineComponent({
      setup() {
        return () =>
          h(
            'view',
            ids.value.map((id) => h(WdSidebarItem, { key: id, value: values[id], label: id }))
          )
      }
    })
    const wrapper = mount(WdSidebar, {
      props: { modelValue: 2 },
      slots: { default: () => h(Wrapped) },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    expect(states(wrapper).B.prefix).toBe(true)
    expect(states(wrapper).A.prefix).toBe(false)
    ids.value = ['A', 'C']
    await flush()
    // 活动项仍是 C；删除 B 后 A 成为它的前置项，需刷新成前置圆角。
    expect(states(wrapper).A.prefix).toBe(true)
  })

  it('嵌套 Sidebar 各自维护顺序，内层成员不影响外层圆角', async () => {
    const wrapper = mount(WdSidebar, {
      props: { modelValue: 1 },
      slots: {
        default: () => [
          h(WdSidebarItem, { key: 'o1', value: 0, label: '外一' }),
          h(WdSidebarItem, { key: 'o2', value: 1, label: '外二' }),
          h(
            WdSidebar,
            { key: 'inner', modelValue: 10 },
            { default: () => [h(WdSidebarItem, { key: 'i1', value: 10, label: '内一' }), h(WdSidebarItem, { key: 'i2', value: 11, label: '内二' })] }
          )
        ]
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    const outerStates = states(wrapper)
    expect(outerStates['外一'].suffix).toBe(false)
    expect(outerStates['外一'].prefix).toBe(true)
    expect(outerStates['内一'].prefix).toBe(false)
    expect(outerStates['内一'].suffix).toBe(false)
    const inner = wrapper.findAll('.wd-sidebar').at(-1)!
    expect(inner.findAll('.wd-sidebar-item')[0].classes()).not.toContain('wd-sidebar-item--prefix')
  })

  it('微信策略不调用元素树/VNode 查询，直接使用注册顺序', async () => {
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    if (registrationOrder) {
      expect(probe.calls).toBe(0)
    } else {
      expect(probe.calls).toBeGreaterThan(0)
    }
    expect(states(wrapper).B.active).toBe(true)
  })
})

describe('Sidebar 顺序查询失败与恢复', () => {
  it('App/Web 查询失败时停用邻接圆角但保留选中，恢复后自动生效', async () => {
    if (!queryStrategy) return
    probe.vnode = () => null
    probe.element = () => null
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    const unavailable = states(wrapper)
    expect(unavailable.B.active).toBe(true)
    expect(unavailable.A.prefix).toBe(false)
    expect(unavailable.C.suffix).toBe(false)
    expect(console.warn).toHaveBeenCalled()

    probe.vnode = null
    probe.element = null
    await wrapper.setProps({ modelValue: 1, customClass: 'recovered' })
    await flush()
    const recovered = states(wrapper)
    expect(recovered.A.prefix).toBe(true)
    expect(recovered.C.suffix).toBe(true)
  })

  it('查询结果缺项或重复时同样不提交圆角', async () => {
    if (!queryStrategy) return
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    if (registrationOrder) return

    probe.vnode = () => ['A', 'A']
    probe.element = () => ['A', 'A']
    await wrapper.setProps({ modelValue: 1, customClass: 'dup' })
    await flush()
    const duplicate = states(wrapper)
    expect(duplicate.A.prefix).toBe(false)

    probe.vnode = () => ['A']
    probe.element = () => ['A']
    await wrapper.setProps({ modelValue: 1, customClass: 'missing' })
    await flush()
    const missing = states(wrapper)
    expect(missing.A.prefix).toBe(false)
    expect(missing.B.active).toBe(true)
  })
})
