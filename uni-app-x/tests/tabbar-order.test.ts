import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdTabbar from '../uni_modules/wot-ui-x/components/wd-tabbar/wd-tabbar.vue'
import WdTabbarItem from '../uni_modules/wot-ui-x/components/wd-tabbar-item/wd-tabbar-item.vue'
import {
  alignOrder,
  readElementOrder,
  resolveTabbarIndex,
  resolveTabbarValue,
  type TabbarElement
} from '../uni_modules/wot-ui-x/components/wd-tabbar/order'

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信按声明的注册顺序；App/Web 按实际查询到的元素树/VNode 顺序。 */
const registrationOrder = platform === 'mp-weixin'
/** 只有 App/Web 分支存在“查询失败必须明确不可用”的契约；微信不使用查询。 */
const queryStrategy = platform === 'app' || platform === 'h5'

const probe = vi.hoisted(() => ({
  element: null as null | (() => string[] | null),
  vnode: null as null | (() => string[] | null),
  calls: 0
}))

vi.mock('../uni_modules/wot-ui-x/components/wd-tabbar/order', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-tabbar/order')>()
  return {
    ...actual,
    readElementOrder: (root: TabbarElement | null) => {
      probe.calls++
      return probe.element ? probe.element() : actual.readElementOrder(root)
    }
  }
})

vi.mock('../uni_modules/wot-ui-x/components/wd-tabbar/order-vnode', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-tabbar/order-vnode')>()
  return {
    ...actual,
    readVNodeOrder: (instance: Parameters<typeof actual.readVNodeOrder>[0]) => {
      probe.calls++
      return probe.vnode ? probe.vnode() : actual.readVNodeOrder(instance)
    }
  }
})

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.restoreAllMocks()
})

beforeEach(() => {
  probe.element = null
  probe.vnode = null
  probe.calls = 0
})

async function flush(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

function activeTitles(wrapper: ReturnType<typeof mountList>['wrapper']): string[] {
  return wrapper
    .findAll('.wd-tabbar-item')
    .filter((item) => item.find('.wd-tabbar-item__body-title').classes().includes('is-active'))
    .map((item) => item.find('.wd-tabbar-item__body-title').text())
}

function mountList(ids: string[], modelValue: number | string = 1) {
  const items = ref(ids)
  const wrapper = mount(WdTabbar, {
    props: { modelValue },
    slots: {
      default: () => items.value.map((id) => h(WdTabbarItem, { key: id, title: id }))
    },
    global: { config: { warnHandler: () => {} } }
  })
  return { items, wrapper }
}

describe('Tabbar 顺序纯函数', () => {
  it('readElementOrder 只读取已渲染 id，null/空根明确失败', () => {
    expect(readElementOrder(null)).toBeNull()
    const root: TabbarElement = {
      id: 'root',
      children: [
        { id: 'a', children: [] },
        { id: '', children: [{ id: 'b', children: [] }] }
      ]
    }
    expect(readElementOrder(root)).toEqual(['root', 'a', 'b'])
  })

  it('alignOrder 过滤外部 id，重复/缺失/空查询都失败', () => {
    const registered = ['a', 'b', 'c']
    expect(alignOrder(['x', 'a', 'b', 'c', 'y'], registered)).toEqual({ ids: ['a', 'b', 'c'] })
    expect(alignOrder(null, registered).failure).toBe('query-failed')
    expect(alignOrder([], registered).failure).toBe('incomplete')
    expect(alignOrder(['a', 'b'], registered).failure).toBe('incomplete')
    expect(alignOrder(['a', 'b', 'c', 'a'], registered).failure).toBe('duplicate-id')
  })

  it('resolveTabbarIndex/resolveTabbarValue 保留显式 0 与空串，无索引时不猜 0', () => {
    expect(resolveTabbarIndex(['a', 'b'], 'b')).toBe(1)
    expect(resolveTabbarIndex(['a', 'b'], 'x')).toBe(-1)
    expect(resolveTabbarValue(['a', 'b'], 'a', undefined)).toBe(0)
    expect(resolveTabbarValue(['a', 'b'], 'x', undefined)).toBeUndefined()
    expect(resolveTabbarValue(['a', 'b'], 'a', 0)).toBe(0)
    expect(resolveTabbarValue(['a', 'b'], 'a', '')).toBe('')
  })
})

describe('Tabbar 动态成员与顺序策略', () => {
  it('初始 A/B/C 选中 B', async () => {
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    expect(activeTitles(wrapper)).toEqual(['B'])
  })

  it('只移动已有 key：微信保持注册序号，App/Web 跟随查询顺序', async () => {
    const { items, wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    items.value = ['C', 'A', 'B']
    await flush()
    if (registrationOrder) {
      // 旧版微信实测：纯重排不改变注册顺序，index 1 仍是 B。
      expect(activeTitles(wrapper)).toEqual(['B'])
    } else {
      // 实际渲染顺序 C/A/B 下 index 1 是 A。
      expect(activeTitles(wrapper)).toEqual(['A'])
    }
  })

  it('中间插入 D 后：微信保持注册追加，App/Web 跟随当前渲染位置', async () => {
    const { items, wrapper } = mountList(['A', 'B', 'C'], 2)
    await flush()
    items.value = ['A', 'B', 'D', 'C']
    await flush()
    if (registrationOrder) {
      // 旧版微信：新项追加注册，顺序 A/B/C/D；modelValue=2 仍是 C。
      expect(activeTitles(wrapper)).toEqual(['C'])
    } else {
      // 当前渲染顺序 A/B/D/C 下 index 2 是 D。
      expect(activeTitles(wrapper)).toEqual(['D'])
    }
  })

  it('删除非活动项后索引随当前集合前移，但不会自动改写父级 modelValue', async () => {
    const ids = ref(['A', 'B', 'C'])
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 2 },
      slots: {
        default: () => ids.value.map((id) => h(WdTabbarItem, { key: id, title: id }))
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    expect(activeTitles(wrapper)).toEqual(['C'])
    ids.value = ['A', 'C']
    await flush()
    // modelValue 仍是 2，但当前集合只有索引 0/1：没有活动项，也不静默回退。
    expect(activeTitles(wrapper)).toEqual([])
    await wrapper.setProps({ modelValue: 1 })
    await flush()
    expect(activeTitles(wrapper)).toEqual(['C'])
  })

  it('嵌套 Tabbar 的后代不会进入外层顺序', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 1 },
      slots: {
        default: () => [
          h(WdTabbarItem, { key: 'a', title: 'A' }),
          h(
            WdTabbar,
            { key: 'inner', modelValue: 0 },
            {
              default: () => [h(WdTabbarItem, { key: 'x', title: 'X' })]
            }
          ),
          h(WdTabbarItem, { key: 'c', title: 'C' })
        ]
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    const outers = wrapper.findAll('.wd-tabbar-item').filter((item) => item.text() !== 'X')
    const active = outers.filter((item) => item.find('.wd-tabbar-item__body-title').classes().includes('is-active'))
    expect(active.map((item) => item.find('.wd-tabbar-item__body-title').text())).toEqual(['C'])
  })

  it('普通包装组件内的 Item 仍按最近父级注册与查询', async () => {
    const Wrap = defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h('view', { class: 'wrap' }, slots.default?.())
    })
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 1 },
      slots: {
        default: () => [
          h(WdTabbarItem, { key: 'a', title: 'A' }),
          h(Wrap, { key: 'wrap' }, { default: () => h(WdTabbarItem, { key: 'b', title: 'B' }) })
        ]
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    expect(activeTitles(wrapper)).toEqual(['B'])
  })

  it('声明顺序策略查询失败时明确未就绪：无名项不选中，具名项仍可用', async () => {
    if (!queryStrategy) return
    probe.element = () => null
    probe.vnode = () => null
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const items = ref([
      { id: 'a', title: 'A', name: undefined as number | string | undefined },
      { id: 'b', title: 'B', name: 1 as number | string | undefined },
      { id: 'c', title: 'C', name: 2 as number | string | undefined }
    ])
    const calls: string[] = []
    const wrapper = mount(WdTabbar, {
      props: {
        modelValue: 1,
        'onUpdate:modelValue': (value: number | string) => calls.push('update:' + String(value)),
        onChange: (payload: { value: number | string }) => calls.push('change:' + String(payload.value))
      },
      slots: {
        default: () => items.value.map((item) => h(WdTabbarItem, { key: item.id, name: item.name, title: item.title }))
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    // 无名项 A 在不可用顺序下不判定选中；具名项 B 仍按 name 激活。
    expect(activeTitles(wrapper)).toEqual(['B'])
    expect(warn).toHaveBeenCalled()
    await wrapper.findAll('.wd-tabbar-item')[0].trigger('click')
    await flush()
    expect(calls).toEqual([])
    // 具名项不依赖顺序，仍可切换。
    await wrapper.findAll('.wd-tabbar-item')[2].trigger('click')
    await flush()
    expect(calls).toEqual(['update:2', 'change:2'])
    warn.mockRestore()
  })

  it('查询失败后恢复完整顺序时自动回到 ready', async () => {
    if (!queryStrategy) return
    probe.element = () => null
    probe.vnode = () => null
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    expect(activeTitles(wrapper)).toEqual([])
    const ids = wrapper.findAll('.wd-tabbar-item').map((item) => item.attributes('id') as string)
    expect(ids.length).toBe(3)
    probe.element = () => ids
    probe.vnode = () => ids
    // 父级更新会触发 onUpdated → 重新查询。
    await wrapper.setProps({ modelValue: 2 })
    await flush()
    expect(activeTitles(wrapper)).toEqual(['C'])
    warn.mockRestore()
  })
})
