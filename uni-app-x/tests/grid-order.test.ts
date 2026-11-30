import { readFileSync } from 'node:fs'
import path from 'node:path'
import { initPreContext, preJs } from '@dcloudio/uni-cli-shared'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdGrid from '../uni_modules/wot-ui-x/components/wd-grid/wd-grid.vue'
import WdGridItem from '../uni_modules/wot-ui-x/components/wd-grid-item/wd-grid-item.vue'
import { alignOrder, type GridElement } from '../uni_modules/wot-ui-x/components/wd-grid/order'

// jsdom 下 import.meta.url 不是 file 协议，按工作区相对路径读取真实 SFC 源码；内容与 `?raw` 导入一致。
const workspaceRoot = process.cwd().endsWith('uni-app-x') ? path.resolve(process.cwd(), '..') : process.cwd()
const gridSource = readFileSync(path.resolve(workspaceRoot, 'uni-app-x/uni_modules/wot-ui-x/components/wd-grid/wd-grid.vue'), 'utf8')

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信按声明的注册顺序；App/Web 按实际查询到的元素树/VNode 顺序。 */
const registrationOrder = platform === 'mp-weixin'
/** 只有 App/Web 分支存在“查询失败必须明确降级”的契约；微信不使用查询。 */
const queryStrategy = platform === 'app' || platform === 'h5'

/**
 * 三个平台的查询入口都由本文件替换为可控探针，其余实现仍用真实模块。
 * probe.read 为 null 时委托真实实现，保证正常路径不是被伪造的。
 */
const probe = vi.hoisted(() => ({ read: null as null | (() => string[] | null), calls: 0 }))

vi.mock('../uni_modules/wot-ui-x/components/wd-grid/order', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-grid/order')>()
  return {
    ...actual,
    readElementOrder: (root: GridElement | null) => {
      probe.calls++
      return probe.read ? probe.read() : actual.readElementOrder(root)
    }
  }
})

vi.mock('../uni_modules/wot-ui-x/components/wd-grid/order-vnode', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-grid/order-vnode')>()
  return {
    ...actual,
    readVNodeOrder: (instance: Parameters<typeof actual.readVNodeOrder>[0]) => {
      probe.calls++
      return probe.read ? probe.read() : actual.readVNodeOrder(instance)
    }
  }
})

enableAutoUnmount(afterEach)

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
  await nextTick()
}

function mountList(ids: string[] = ['A', 'B', 'C'], props: Record<string, unknown> = { column: 3, border: true }) {
  const items = ref(ids)
  const wrapper = mount(WdGrid, {
    props,
    slots: { default: () => items.value.map((id) => h(WdGridItem, { key: id, text: id })) }
  })
  return { items, wrapper }
}

/** DOM 顺序 + 每项 id + 是否输出首行外的上分隔线与右边线。 */
function borderMap(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-grid-item').map((item) => ({
    id: item.attributes('id'),
    top: item.find('.wd-grid-item__border--top').exists(),
    right: item.find('.wd-grid-item__border--right').exists()
  }))
}

function topIds(wrapper: VueWrapper) {
  return wrapper
    .findAll('.wd-grid-item')
    .filter((item) => item.find('.wd-grid-item__border--top').exists())
    .map((item) => item.attributes('id'))
}

function itemIds(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-grid-item').map((item) => item.attributes('id') || '')
}

beforeEach(() => {
  probe.read = null
  probe.calls = 0
  vi.restoreAllMocks()
})

describe('顺序校验纯函数', () => {
  it('完整且唯一的已注册顺序才算成功', () => {
    expect(alignOrder(['a', 'b', 'c'], ['a', 'b', 'c'])).toEqual({ ids: ['a', 'b', 'c'] })
    expect(alignOrder(['c', 'a', 'b'], ['a', 'b', 'c'])).toEqual({ ids: ['c', 'a', 'b'] })
    expect(alignOrder([], [])).toEqual({ ids: [] })
  })

  it('查询为空、仅部分结果、重复 id 都返回明确失败原因', () => {
    expect(alignOrder(null, ['a', 'b'])).toEqual({ ids: null, failure: 'query-failed' })
    expect(alignOrder(['a'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
    expect(alignOrder(['a', 'a', 'b'], ['a', 'b'])).toEqual({ ids: null, failure: 'duplicate-id' })
  })

  it('只接受已注册 id，嵌套父级成员不会误归当前 Grid', () => {
    expect(alignOrder(['inner-1', 'a', 'inner-2', 'b'], ['a', 'b'])).toEqual({ ids: ['a', 'b'] })
    // 只剩他组或全部缺失时仍是失败，不会用剩余项拼出一个“成功”顺序
    expect(alignOrder(['inner-1', 'inner-2'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
  })
})

describe('三平台顺序基线', () => {
  it('初始 A/B/C 首行都不输出上分隔线，末项不输出右边线', async () => {
    const { wrapper } = mountList()
    await flush()
    const map = borderMap(wrapper)
    expect(map.map((item) => item.top)).toEqual([false, false, false])
    expect(map.map((item) => item.right)).toEqual([true, true, false])
    expect(wrapper.findAll('.wd-grid-item').map((item) => item.text())).toEqual(['A', 'B', 'C'])
  })

  it('只重排已有 key 不重建成员，并按平台策略更新索引', async () => {
    const { items, wrapper } = mountList()
    await flush()
    const before = borderMap(wrapper)
    items.value = ['C', 'B', 'A']
    await flush()
    const after = borderMap(wrapper)
    expect(wrapper.findAll('.wd-grid-item').map((item) => item.text())).toEqual(['C', 'B', 'A'])
    expect(new Set(after.map((item) => item.id))).toEqual(new Set(before.map((item) => item.id)))
    // 微信保持注册顺序 A/B/C；App/Web 跟随渲染顺序 C/B/A
    expect(after.map((item) => item.right)).toEqual(registrationOrder ? [false, true, true] : [true, true, false])
  })

  it('中间插入 D：只有第二行首项获得上分隔线', async () => {
    const { items, wrapper } = mountList()
    await flush()
    items.value = ['A', 'B', 'D', 'C']
    await flush()
    const domTexts = wrapper.findAll('.wd-grid-item').map((item) => item.text())
    expect(domTexts).toEqual(['A', 'B', 'D', 'C'])
    const topTexts = wrapper
      .findAll('.wd-grid-item')
      .filter((item) => item.find('.wd-grid-item__border--top').exists())
      .map((item) => item.text())
    // 微信注册顺序把 D 追加在末尾，App/Web 的 D 渲染在第三位
    expect(topTexts).toEqual(registrationOrder ? ['D'] : ['C'])
  })

  it('删除 B 后成员与首行规则同步，恢复 B 后按平台策略追加或回到声明位置', async () => {
    const { items, wrapper } = mountList()
    await flush()
    const originalIds = new Set(borderMap(wrapper).map((item) => item.id))
    items.value = ['A', 'C']
    await flush()
    expect(wrapper.findAll('.wd-grid-item').map((item) => item.text())).toEqual(['A', 'C'])
    expect(borderMap(wrapper).map((item) => item.right)).toEqual([true, false])

    items.value = ['A', 'B', 'C']
    await flush()
    const restored = borderMap(wrapper)
    expect(wrapper.findAll('.wd-grid-item').map((item) => item.text())).toEqual(['A', 'B', 'C'])
    const restoredIds = new Set(restored.map((item) => item.id))
    // B 是新实例，不沿用旧 id
    expect(restoredIds.size).toBe(3)
    expect([...restoredIds].filter((id) => originalIds.has(id))).toHaveLength(2)
    const rightTexts = wrapper
      .findAll('.wd-grid-item')
      .filter((item) => item.find('.wd-grid-item__border--right').exists())
      .map((item) => item.text())
    expect(rightTexts).toEqual(registrationOrder ? ['A', 'C'] : ['A', 'B'])
  })

  it('清空成员后不再输出分隔线，重新加入后恢复', async () => {
    const { items, wrapper } = mountList()
    await flush()
    items.value = []
    await flush()
    expect(wrapper.findAll('.wd-grid-item')).toHaveLength(0)

    items.value = ['A', 'B']
    await flush()
    const map = borderMap(wrapper)
    expect(map).toHaveLength(2)
    expect(map.map((item) => item.right)).toEqual([true, false])
  })
})

describe('普通包装组件与嵌套 Grid', () => {
  it('普通包装组件增删成员时父级能收到注册/注销并刷新', async () => {
    const ids = ref(['A', 'B', 'C'])
    const WrappedList = defineComponent({
      setup() {
        return () =>
          h(
            'view',
            ids.value.map((id) => h(WdGridItem, { key: id, text: id }))
          )
      }
    })
    const wrapper = mount(WdGrid, { props: { column: 3, border: true }, slots: { default: () => h(WrappedList) } })
    await flush()
    expect(borderMap(wrapper).map((item) => item.right)).toEqual([true, true, false])
    ids.value = ['A', 'C']
    await flush()
    expect(wrapper.findAll('.wd-grid-item').map((item) => item.text())).toEqual(['A', 'C'])
    expect(borderMap(wrapper).map((item) => item.right)).toEqual([true, false])
  })

  it('普通包装组件自身更新：Web 观察 DOM 变化后更新，微信保持注册顺序，App 缺口单独记录', async () => {
    // 包装组件持有自己的状态：重排不改 props，也不重新渲染 Grid 自身。
    const wrappedOrder = ref(['A', 'B', 'C'])
    const WrappedList = defineComponent({
      setup() {
        return () =>
          h(
            'view',
            wrappedOrder.value.map((id) => h(WdGridItem, { key: id, text: id }))
          )
      }
    })
    const wrapper = mount(WdGrid, { props: { column: 3, border: true }, slots: { default: () => h(WrappedList) } })
    await flush()
    const beforeRight = new Map(borderMap(wrapper).map((item) => [item.id, item.right]))
    wrappedOrder.value = ['C', 'B', 'A']
    await flush()
    expect(wrapper.findAll('.wd-grid-item').map((item) => item.text())).toEqual(['C', 'B', 'A'])
    const afterRight = new Map(borderMap(wrapper).map((item) => [item.id, item.right]))
    if (platform === 'h5') {
      // Web 分支由 DOM 观察触发重查，索引跟随新的渲染顺序
      expect(afterRight).not.toEqual(beforeRight)
    } else {
      // App 目前只能靠自身更新或成员通知触发重查：包装组件内部纯重排不会通知到 Grid，属于已记录缺口
      expect(afterRight).toEqual(beforeRight)
    }
  })

  it('嵌套插槽传递：包装组件内的 slot 子项仍注册到最近 Grid 并参与顺序', async () => {
    const Shell = defineComponent({
      setup(_, { slots }) {
        return () => h('view', { class: 'shell' }, slots.default ? slots.default() : [])
      }
    })
    const ids = ref(['A', 'B', 'C'])
    const wrapper = mount(WdGrid, {
      props: { column: 3, border: true },
      slots: { default: () => h(Shell, null, { default: () => ids.value.map((id) => h(WdGridItem, { key: id, text: id })) }) }
    })
    await flush()
    expect(wrapper.findAll('.shell .wd-grid-item').map((item) => item.text())).toEqual(['A', 'B', 'C'])
    expect(borderMap(wrapper).map((item) => item.right)).toEqual([true, true, false])

    ids.value = ['C', 'B', 'A']
    await flush()
    expect(wrapper.findAll('.shell .wd-grid-item').map((item) => item.text())).toEqual(['C', 'B', 'A'])
    // 微信保持注册顺序 A/B/C；Web 由 DOM 观察重查后跟随 C/B/A；
    // App 的包装组件内纯 key 重排既不改子项 props 也不触发 Grid 更新，属于已记录缺口（同 §5 缺口 1）。
    expect(borderMap(wrapper).map((item) => item.right)).toEqual(platform === 'h5' ? [true, true, false] : [false, true, true])
  })

  it('嵌套 Grid 各自维护顺序，后代成员不会误归外层', async () => {
    const innerIds = ref(['I1', 'I2', 'I3'])
    const wrapper = mount(WdGrid, {
      props: { column: 2, border: true },
      slots: {
        default: () => [
          h(WdGridItem, { key: 'O1', text: 'O1' }),
          h(WdGridItem, { key: 'O2', text: 'O2' }),
          h(WdGrid, { key: 'inner', column: 3, border: true }, { default: () => innerIds.value.map((id) => h(WdGridItem, { key: id, text: id })) })
        ]
      }
    })
    await flush()
    const bodies = wrapper.findAll('.wd-grid__body').map((body) => body.element as HTMLElement)
    const directItems = (body: HTMLElement) => Array.from(body.children).filter((child) => child.classList.contains('wd-grid-item')) as HTMLElement[]
    const hasRight = (element: HTMLElement) => !!element.querySelector('.wd-grid-item__border--right')
    const hasTop = (element: HTMLElement) => !!element.querySelector('.wd-grid-item__border--top')

    const outerItems = directItems(bodies[0])
    expect(outerItems.map((item) => item.textContent)).toEqual(['O1', 'O2'])
    expect(outerItems.map(hasRight)).toEqual([true, false])
    const innerItems = directItems(bodies[1])
    expect(innerItems.map((item) => item.textContent)).toEqual(['I1', 'I2', 'I3'])
    expect(innerItems.map(hasRight)).toEqual([true, true, false])

    // 内层新增不改变外层首行/末项规则
    innerIds.value = ['I1', 'I2', 'I3', 'I4']
    await flush()
    expect(directItems(bodies[0]).map(hasTop)).toEqual([false, false])
    expect(directItems(bodies[1])).toHaveLength(4)
  })
})

describe.skipIf(!queryStrategy)('App/Web 查询失败契约', () => {
  it('查询为 null 时顺序不可用：清除索引、停用第二行间距与环绕边框并告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList(['A', 'B', 'C', 'D'], { column: 3, border: true, gutter: 10 })
    await flush()
    const margins = () => wrapper.findAll('.wd-grid-item').map((item) => (item.element as HTMLElement).style.marginTop)
    const ringWidths = () => wrapper.findAll('.wd-grid-item__content').map((item) => (item.element as HTMLElement).style.borderWidth)
    // 成功状态：第四项进入第二行并环绕边框
    expect(margins()).toEqual(['', '', '', '10px'])
    expect(ringWidths()).toEqual(['1px', '1px', '1px', '1px'])

    probe.read = () => null
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    expect(margins()).toEqual(['', '', '', ''])
    // 环绕边框只取决于 border+gutter，不依赖索引，失败时保留
    expect(ringWidths()).toEqual(['1px', '1px', '1px', '1px'])
    expect(wrapper.findAll('.wd-grid-item__border')).toHaveLength(0)
    expect(warn).toHaveBeenCalled()
    expect(warn.mock.calls.at(-1)?.[0]).toContain('[wd-grid] 顺序不可用')
    // 宽度仍按成员数安全输出
    expect(parseFloat((wrapper.findAll('.wd-grid-item')[0].element as HTMLElement).style.width)).toBeCloseTo(100 / 3, 3)
  })

  it('仅返回部分成员时同样判为不可用，不把剩余项拼成成功顺序', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList()
    await flush()
    const ids = itemIds(wrapper)
    probe.read = () => ids.slice(0, 1)
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    expect(wrapper.findAll('.wd-grid-item__border')).toHaveLength(0)
    expect(warn.mock.calls.at(-1)?.[0]).toContain('只返回部分已注册成员')
  })

  it('重复 id 判为不可用', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList()
    await flush()
    const ids = itemIds(wrapper)
    probe.read = () => [ids[0], ids[0], ids[1], ids[2]]
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    expect(wrapper.findAll('.wd-grid-item__border')).toHaveLength(0)
    expect(warn.mock.calls.at(-1)?.[0]).toContain('顺序中出现重复 id')
  })

  it('只剩其他 Grid 的成员属于错误归属，明确失败而非借用他组顺序', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(WdGrid, {
      props: { column: 3, border: true },
      slots: {
        default: () => [
          h(WdGridItem, { key: 'A', text: 'A' }),
          h(
            WdGrid,
            { key: 'inner', column: 2 },
            { default: () => [h(WdGridItem, { key: 'I1', text: 'I1' }), h(WdGridItem, { key: 'I2', text: 'I2' })] }
          )
        ]
      }
    })
    await flush()
    const innerIds = wrapper.findAll('.wd-grid__body .wd-grid__body .wd-grid-item').map((item) => item.attributes('id') || '')
    probe.read = () => innerIds
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    const outer = wrapper.find('.wd-grid > .wd-grid__body > .wd-grid-item')
    expect(outer.find('.wd-grid-item__border--right').exists()).toBe(false)
    expect(warn.mock.calls.at(-1)?.[0]).toContain('只返回部分已注册成员')
  })

  it('失败时不回落到注册顺序或上次成功快照', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList(['A', 'B', 'C', 'D'], { column: 3, border: true })
    await flush()
    // 成功状态下 D 在第四位（第二行首项）才有上分隔线
    const readyTop = wrapper.findAll('.wd-grid-item').filter((item) => item.find('.wd-grid-item__border--top').exists())
    expect(readyTop).toHaveLength(1)
    expect(readyTop[0].text()).toBe('D')

    probe.read = () => null
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    // 若回落到注册顺序，D 仍会有上分隔线；这里必须一项都没有
    expect(wrapper.findAll('.wd-grid-item__border--top')).toHaveLength(0)
    expect(wrapper.findAll('.wd-grid-item__border--right')).toHaveLength(0)
  })

  it('恢复完整查询后重新发布索引，告警不重复刷屏', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList(['A', 'B', 'C', 'D'], { column: 3, border: true })
    await flush()
    probe.read = () => null
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    const failWarnCount = warn.mock.calls.length
    await wrapper.setProps({ customStyle: 'background-color:transparent;padding:0px;' })
    await flush()
    expect(warn.mock.calls.length).toBe(failWarnCount)
    expect(failWarnCount).toBe(1)

    probe.read = null
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    const map = borderMap(wrapper)
    expect(map).toHaveLength(4)
    expect(wrapper.findAll('.wd-grid-item__border--top')).toHaveLength(1)
  })

  it('成员变化期间返回的旧快照不会被当作成功', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { items, wrapper } = mountList()
    await flush()
    items.value = ['A', 'B', 'C', 'D']
    // 模拟上一次成员集合（A/B/C）的晚到结果
    const stale = itemIds(wrapper).slice(0, 3)
    probe.read = () => stale
    await flush()
    expect(wrapper.findAll('.wd-grid-item')).toHaveLength(4)
    expect(wrapper.findAll('.wd-grid-item__border')).toHaveLength(0)
    expect(warn).toHaveBeenCalled()
  })

  it('卸载期间返回的响应不写回，也不触发新的告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList()
    await flush()
    const before = warn.mock.calls.length
    wrapper.unmount()
    probe.read = () => null
    await flush()
    expect(warn.mock.calls.length).toBe(before)
  })

  it('同一有效快照不重复查询，flush 后不会形成更新循环', async () => {
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    const first = probe.calls
    expect(first).toBeGreaterThan(0)
    await flush()
    await flush()
    expect(probe.calls - first).toBeLessThanOrEqual(2)
    expect(wrapper.findAll('.wd-grid-item')).toHaveLength(3)
  })
})

describe('微信注册顺序策略', () => {
  it('微信不读取元素树/VNode，仅按注册顺序发布', async () => {
    if (!registrationOrder) return
    const { wrapper } = mountList()
    await flush()
    expect(probe.calls).toBe(0)
    expect(borderMap(wrapper).map((item) => item.right)).toEqual([true, true, false])
  })
})

describe('Grid 平台依赖隔离（预处理检查，不代替目标编译）', () => {
  const filename = 'wd-grid.vue'
  const compile = (target: 'app' | 'h5' | 'mp-weixin') => {
    initPreContext(target, {}, undefined, true)
    return preJs(gridSource, filename)
  }

  it('App 只保留元素树读取，Web 只保留 VNode，微信只保留注册顺序', () => {
    try {
      const app = compile('app')
      expect(app).toContain('readElementOrder(body.value)')
      expect(app).not.toContain('order-vnode')
      expect(app).not.toContain('readVNodeOrder')
      expect(app).not.toMatch(/strategy = 'registration'/)

      const h5 = compile('h5')
      expect(h5).toContain('./order-vnode')
      expect(h5).toContain('readVNodeOrder(instance)')
      expect(h5).not.toContain('readElementOrder')

      const weixin = compile('mp-weixin')
      expect(weixin).toMatch(/strategy = 'registration'/)
      expect(weixin).not.toContain('order-vnode')
      expect(weixin).not.toContain('readVNodeOrder')
      expect(weixin).not.toContain('readElementOrder')
    } finally {
      // 恢复当前测试平台，避免影响后续测试文件的 SFC 预处理
      initPreContext(platform as 'app' | 'h5' | 'mp-weixin', {}, undefined, true)
    }
  })
})
