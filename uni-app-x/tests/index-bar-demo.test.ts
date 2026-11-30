import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import IndexPage from '../pages/index-bar/index.uvue'
import DiagnosticsPage from '../pages/index-bar/diagnostics.uvue'
import WdSearch from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'
import { CITY_GROUPS, filterCityGroups } from '../pages/index-bar/demo-data'

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信按注册顺序，新增项追加；App/Web 跟随实际渲染顺序。 */
const registrationOrder = platform === 'mp-weixin'

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], resize: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onResize: (callback: () => void) => pageHooks.resize.push(callback)
}))

interface Selection {
  selector: string
  all: boolean
}

function anchorNodes(scope: Element): Element[] {
  return Array.from(scope.querySelectorAll('.wd-index-anchor'))
}

function rectFor(scope: unknown, selector: string) {
  const root = ((scope as { $el?: Element } | null)?.$el ?? document.body) as Element
  if (selector.startsWith('#')) {
    const id = selector.slice(1)
    if (root.id === id) {
      if (root.classList.contains('wd-index-anchor')) return { top: 10, left: 0, width: 300, height: 40 }
      return { top: 0, left: 0, width: 300, height: 400 }
    }
    const node = root.querySelector(selector)
    if (!node) return null
    if (node.classList.contains('wd-index-bar__body')) return { top: 0, left: 0, width: 300, height: 1600 }
    if (node.classList.contains('wd-index-anchor')) {
      const bar = node.closest('.wd-index-bar') ?? document.body
      const index = anchorNodes(bar).indexOf(node)
      return { top: 10 + index * 200, left: 0, width: 300, height: 40 }
    }
    if (node.classList.contains('wd-index-bar__sidebar')) return { top: 100, left: 0, width: 20, height: 160 }
    return { top: 0, left: 0, width: 300, height: 20 }
  }
  if (selector === '.wd-index-bar__sidebar') {
    const node = root.querySelector(selector)
    if (!node) return null
    return { top: 100, left: 0, width: 20, height: anchorNodes(root).length * 20 }
  }
  return null
}

function listFor(scope: unknown, selector: string) {
  const root = ((scope as { $el?: Element } | null)?.$el ?? document.body) as Element
  if (selector !== '.wd-index-bar__index') return []
  return Array.from(root.querySelectorAll(selector)).map(() => ({ top: 100, left: 0, width: 20, height: 20 }))
}

let showToast: ReturnType<typeof vi.fn>
let navigateTo: ReturnType<typeof vi.fn>

beforeEach(() => {
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.resize.length = 0
  showToast = vi.fn()
  navigateTo = vi.fn()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    showToast,
    navigateTo,
    createSelectorQuery() {
      let scope: unknown = null
      const selections: Selection[] = []
      const query = {
        in(value: unknown) {
          scope = value
          return query
        },
        select(selector: string) {
          selections.push({ selector, all: false })
          return { boundingClientRect: () => query }
        },
        selectAll(selector: string) {
          selections.push({ selector, all: true })
          return { boundingClientRect: () => query }
        },
        exec(done: (result: unknown) => void) {
          done(selections.map((item) => (item.all ? listFor(scope, item.selector) : rectFor(scope, item.selector))))
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 80) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function anchorLabels(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-index-anchor').map((item) => item.text())
}

function sidebarLabels(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-index-bar__index').map((item) => item.text())
}

async function search(wrapper: VueWrapper, value: string) {
  const field = wrapper.findComponent(WdSearch)
  field.vm.$emit('update:modelValue', value)
  field.vm.$emit('search')
  await settle()
}

describe('IndexBar Demo 数据与搜索', () => {
  it('完整城市数据与旧版 A–H 八组一致', () => {
    expect(CITY_GROUPS.map((group) => group.index)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(CITY_GROUPS.map((group) => group.data.length)).toEqual([9, 14, 19, 13, 3, 7, 10, 33])
    expect(CITY_GROUPS[0].data[0]).toBe('阿坝')
    expect(CITY_GROUPS[1].data[0]).toBe('北京')
    expect(CITY_GROUPS[7].data.at(-1)).toBe('菏泽')
  })

  it('搜索命中的组仍保留组内全部城市，空关键字恢复全部', () => {
    const beijing = filterCityGroups('北京')
    expect(beijing).toHaveLength(1)
    expect(beijing[0].index).toBe('B')
    expect(beijing[0].data).toHaveLength(14)
    expect(filterCityGroups('').map((group) => group.index)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(filterCityGroups('州').map((group) => group.index)).toEqual(['B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(filterCityGroups('不存在的城市')).toEqual([])
  })

  it('主页面保留旧版八个锚点与八个侧栏项，额外搜索放在诊断页', async () => {
    const wrapper = mount(IndexPage, { attachTo: document.body })
    await settle()
    expect(wrapper.findComponent(WdSearch).exists()).toBe(false)
    expect(anchorLabels(wrapper)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(sidebarLabels(wrapper)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(wrapper.findAll('.wd-cell').length).toBe(108)
  })

  it('诊断页搜索过滤后只保留命中组，清空后恢复完整列表', async () => {
    const wrapper = mount(DiagnosticsPage, { attachTo: document.body })
    await settle()
    const filterBar = () => wrapper.findAll('.wd-index-bar').at(-1)!
    await search(wrapper, '北京')
    expect(
      filterBar()
        .findAll('.wd-index-anchor')
        .map((item) => item.text())
    ).toEqual(['B'])
    expect(
      filterBar()
        .findAll('.wd-index-bar__index')
        .map((item) => item.text())
    ).toEqual(['B'])
    expect(filterBar().findAll('.wd-cell').length).toBe(14)

    const field = wrapper.findComponent(WdSearch)
    field.vm.$emit('update:modelValue', '')
    field.vm.$emit('clear')
    await settle()
    expect(
      filterBar()
        .findAll('.wd-index-anchor')
        .map((item) => item.text())
    ).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
  })

  it('点击城市显示旧版文案，诊断入口可导航', async () => {
    const wrapper = mount(IndexPage, { attachTo: document.body })
    await settle()
    await wrapper.findAll('.wd-cell')[0].trigger('click')
    expect(showToast).toHaveBeenCalledWith({ title: '当前点击项：A，城市：阿坝', icon: 'none' })

    await wrapper.find('.page-index-bar__entry').trigger('click')
    expect(navigateTo).toHaveBeenCalledWith({ url: '/pages/index-bar/diagnostics' })
  })
})

describe('IndexBar 诊断页', () => {
  it('动态插入/删除/反转更新锚点，空列表可清空并恢复', async () => {
    const wrapper = mount(DiagnosticsPage, { attachTo: document.body })
    await settle()
    const bars = wrapper.findAll('.wd-index-bar')
    expect(bars).toHaveLength(6)
    expect(bars[0].findAll('.wd-index-anchor').map((item) => item.text())).toEqual(['A', 'B', 'C'])

    const buttons = wrapper.findAll('.wd-button')
    const press = async (text: string) => {
      const button = buttons.find((item) => item.text().includes(text))!
      await button.find('.wd-button__native').trigger('click')
    }
    await press('插入 D')
    await settle()
    expect(bars[0].findAll('.wd-index-anchor').map((item) => item.text())).toEqual(['A', 'D', 'B', 'C'])
    // 渲染顺序三端一致；侧栏顺序体现策略差异：微信新增项追加，App/Web 跟随渲染位置。
    expect(bars[0].findAll('.wd-index-bar__index').map((item) => item.text())).toEqual(
      registrationOrder ? ['A', 'B', 'C', 'D'] : ['A', 'D', 'B', 'C']
    )

    await press('删除首项')
    await settle()
    expect(bars[0].findAll('.wd-index-anchor').map((item) => item.text())).toEqual(['D', 'B', 'C'])

    await press('反转')
    await settle()
    expect(bars[0].findAll('.wd-index-anchor').map((item) => item.text())).toEqual(['C', 'B', 'D'])

    const emptyBar = bars[4]
    expect(emptyBar.findAll('.wd-index-anchor')).toHaveLength(0)
    await press('恢复 A/B')
    await settle()
    expect(emptyBar.findAll('.wd-index-anchor').map((item) => item.text())).toEqual(['A', 'B'])
    await press('清空')
    await settle()
    expect(emptyBar.findAll('.wd-index-anchor')).toHaveLength(0)
  })

  it('两个实例与数字/字符串身份各自渲染侧栏', async () => {
    const wrapper = mount(DiagnosticsPage, { attachTo: document.body })
    await settle()
    const bars = wrapper.findAll('.wd-index-bar')
    expect(bars[1].findAll('.wd-index-bar__index').map((item) => item.text())).toEqual(['A', 'B', 'C'])
    expect(bars[2].findAll('.wd-index-bar__index').map((item) => item.text())).toEqual(['X', 'Y', 'Z'])
    expect(bars[3].findAll('.wd-index-bar__index').map((item) => item.text())).toEqual(['0', '0', '1'])
  })
})
