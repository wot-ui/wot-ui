import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SortButtonPage from '../pages/sort-button/index.uvue'
import { SORT_BUTTON_LONG_TITLE, SORT_BUTTON_PRICE, createSortButtonDemo } from '../pages/sort-button/demo-state'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdSortButton from '../uni_modules/wot-ui-x/components/wd-sort-button/wd-sort-button.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

let logSpy: MockInstance<Parameters<typeof console.log>, ReturnType<typeof console.log>>
beforeEach(() => {
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  logSpy.mockRestore()
  vi.restoreAllMocks()
})

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    'scroll-view': scrollViewStub
  }
}

async function flush(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage() {
  return mount(SortButtonPage, { global: pageGlobal })
}

function sortByClass(wrapper: ReturnType<typeof mount>, customClass: string) {
  const found = wrapper.findAllComponents(WdSortButton).find((item) => item.classes().includes(customClass))
  expect(found).toBeTruthy()
  return found!
}

function iconAt(wrapper: ReturnType<typeof mount>, index: number) {
  return wrapper.findAllComponents(WdIcon)[index]
}

describe('SortButton Demo 旧页对齐', () => {
  it('旧版四个正式示例初值全部为 0，价格文案一致', () => {
    const demo = createSortButtonDemo()
    expect([demo.value1.value, demo.value2.value, demo.value3.value, demo.value4.value]).toEqual([0, 0, 0, 0])
    expect(demo.lastChange.value).toBe('暂无')
    expect(SORT_BUTTON_PRICE).toBe('价格')
    // 诊断示例使用独立初值，不混入旧版四个示例。
    expect(demo.bothValue.value).toBe(0)
    expect(demo.externalValue.value).toBe(0)
    expect(demo.rejectedValue.value).toBe(0)
    expect(demo.longValue.value).toBe(1)
    expect(demo.darkValue.value).toBe(1)
    expect(demo.themedValue.value).toBe(-1)
  })

  it('分组与条目顺序保持旧页，诊断统一排在正式示例之后', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(DemoGroup)
    expect(groups.map((group) => group.props('title'))).toEqual(['组件类型', '组件变体', '组件样式', 'uni-app x 扩展与验证'])
    const items = wrapper.findAllComponents(DemoGroupItem)
    expect(items.map((item) => item.props('title'))).toEqual([
      '基础用法',
      '设置 allow-reset 允许重置按钮',
      '设置 desc-first 优先切换为降序',
      '显示下划线',
      '事件值',
      '同时开启 allow-reset 与 desc-first',
      '外部重置与父级拒绝更新',
      '长标题与点击区',
      '局部主题与暗色'
    ])
  })

  it('前四个示例的 title、allowReset、descFirst、line 与旧页一一对应', () => {
    const wrapper = mountPage()
    const official = wrapper.findAllComponents(WdSortButton).slice(0, 4)
    expect(official.map((item) => item.props('modelValue'))).toEqual([0, 0, 0, 0])
    expect(official.map((item) => item.props('title'))).toEqual([SORT_BUTTON_PRICE, SORT_BUTTON_PRICE, SORT_BUTTON_PRICE, SORT_BUTTON_PRICE])
    expect(official.map((item) => item.props('allowReset'))).toEqual([false, true, false, false])
    expect(official.map((item) => item.props('descFirst'))).toEqual([false, false, true, false])
    expect(official.map((item) => item.props('line'))).toEqual([false, false, false, true])
    expect(official.every((item) => item.find('.wd-sort-button__line').exists() === item.props('line'))).toBe(true)
  })

  it('点击基础示例更新父级 v-model，事件面板与 console.log 同步显示', async () => {
    const wrapper = mountPage()
    const basic = wrapper.findAllComponents(WdSortButton)[0]
    await basic.trigger('click')
    await flush()

    expect(basic.emitted('update:modelValue')?.[0]).toEqual([1])
    expect(basic.emitted('change')?.[0]).toEqual([{ value: 1 }])
    expect(logSpy).toHaveBeenCalledWith(1)
    const panel = wrapper.get('.page-sort-button__event-text').text()
    expect(panel).toContain('基础：1')
    expect(panel).toContain('最近 change：1')

    // 父级回写后第二次点击继续按默认循环进入 -1。
    await wrapper.findAllComponents(WdSortButton)[0].trigger('click')
    await flush()
    expect(wrapper.get('.page-sort-button__event-text').text()).toContain('基础：-1')
  })
})

describe('SortButton Demo 诊断示例', () => {
  it('同时开启 allowReset 与 descFirst 按 0 → -1 → 1 → 0 循环', async () => {
    const wrapper = mountPage()
    const both = sortByClass(wrapper, 'page-sort-button__both-button')
    expect(both.props('allowReset')).toBe(true)
    expect(both.props('descFirst')).toBe(true)
    for (const next of [-1, 1, 0]) {
      await both.trigger('click')
      await flush()
      const emitted = both.emitted('update:modelValue')!
      expect(emitted[emitted.length - 1]).toEqual([next])
    }
    await flush()
    expect(wrapper.get('.page-sort-button__both-note').text()).toContain('当前值：0')
  })

  it('外部重置为 0 后视觉与值同时复位', async () => {
    const wrapper = mountPage()
    const external = sortByClass(wrapper, 'page-sort-button__external-button')
    await external.trigger('click')
    await flush()
    const externalValue = wrapper
      .findAllComponents(WdSortButton)
      .find((item) => item.classes().includes('page-sort-button__external-button'))!
      .props('modelValue')
    expect(externalValue).toBe(1)
    expect(wrapper.get('.page-sort-button__external-note').text()).toContain('外部重置：当前值 1')

    const resetButton = wrapper.findAllComponents(WdButton).find((item) => item.text().includes('重置为 0'))
    expect(resetButton).toBeTruthy()
    await resetButton!.find('button').trigger('click')
    await flush()
    expect(sortByClass(wrapper, 'page-sort-button__external-button').props('modelValue')).toBe(0)
    expect(wrapper.get('.page-sort-button__external-note').text()).toContain('外部重置：当前值 0')
  })

  it('父级拒绝更新时组件仍显示 0，重复点击每次请求 1 且不私自推进', async () => {
    const wrapper = mountPage()
    const reject = sortByClass(wrapper, 'page-sort-button__reject-button')
    await reject.trigger('click')
    await flush()
    await reject.trigger('click')
    await flush()

    expect(reject.emitted('update:modelValue')).toEqual([[1], [1]])
    expect(reject.emitted('change')).toEqual([[{ value: 1 }], [{ value: 1 }]])
    expect(reject.props('modelValue')).toBe(0)
    expect(wrapper.get('.page-sort-button__reject-note').text()).toContain('父级拒绝更新：仍显示 0，拒绝 2 次，最近请求 1')
  })

  it('长标题完整渲染且下划线节点存在，不隐藏点击区', () => {
    const wrapper = mountPage()
    const long = sortByClass(wrapper, 'page-sort-button__long-button')
    expect(long.props('title')).toBe(SORT_BUTTON_LONG_TITLE)
    expect(long.get('.wd-sort-button__text').text()).toBe(SORT_BUTTON_LONG_TITLE)
    expect(long.get<HTMLElement>('.wd-sort-button').element.style.height).toBe('48px')
    expect(long.get<HTMLElement>('.wd-sort-button__line').element.style.opacity).toBe('1')
  })

  it('暗色与局部主题通过 ConfigProvider 实际影响箭头和下划线颜色', () => {
    const wrapper = mountPage()
    const providers = wrapper.findAllComponents(WdConfigProvider)
    expect(providers).toHaveLength(2)
    expect(providers[0].props('theme')).toBe('dark')
    expect(providers[1].props('themeVars')).toEqual({ primary6: '#7C3AED' })

    const light = resolveTheme('light')
    const dark = resolveTheme('dark')
    const darkButton = sortByClass(wrapper, 'page-sort-button__dark-button')
    expect(iconAt(darkButton, 1).props('color')).toBe(dark['primary-6'])
    expect(iconAt(darkButton, 0).props('color')).toBe(dark['icon-auxiliary'])
    expect(darkButton.get<HTMLElement>('.wd-sort-button__line').element.style.backgroundColor).not.toBe('rgb(28, 100, 253)')

    const themed = sortByClass(wrapper, 'page-sort-button__themed-button')
    expect(iconAt(themed, 0).props('color')).toBe('#7C3AED')
    expect(themed.get<HTMLElement>('.wd-sort-button__line').element.style.backgroundColor).toBe('rgb(124, 58, 237)')
    // 页面局部主题不污染其它正式示例。
    expect(iconAt(sortByClass(wrapper, 'page-sort-button__both-button'), 0).props('color')).toBe(light['icon-auxiliary'])
  })
})
