import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SearchPage from '../pages/search/index.uvue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdPopover from '../uni_modules/wot-ui-x/components/wd-popover/wd-popover.vue'
import WdSearch from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

const EXPECTED_GROUPS = ['组件类型', '组件状态', '组件变体', '组件样式', '特殊样式']
const EXPECTED_ITEMS = [
  '基础用法',
  '数字类型',
  '自动聚焦',
  '清空后自动聚焦',
  '禁用且隐藏取消按钮',
  '样式变体',
  '搜索占位符居左',
  '设置最大长度',
  '自定义右侧文案',
  '自定义左侧插槽',
  '自定义输入框右侧图标',
  '自定义右侧插槽',
  '多种插槽组合'
]

const showToast = vi.fn()

function installUni() {
  vi.stubGlobal('uni', { showToast })
}

function mountPage() {
  installUni()
  return mount(SearchPage, { global: pageGlobal })
}

function searches(wrapper: VueWrapper<any>) {
  return wrapper.findAllComponents(WdSearch)
}

function popovers(wrapper: VueWrapper<any>) {
  return wrapper.findAllComponents(WdPopover)
}

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

describe('Search 正式 Demo（jsdom 逻辑与 DOM，不证明原生渲染/路由）', () => {
  it('分组、条目顺序与旧 uni-app/src/subPages/search/Index.vue 逐项一致，保留五个分组', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(EXPECTED_GROUPS)
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual(EXPECTED_ITEMS)
    expect(wrapper.findAllComponents(DemoGroup).every((item) => item.props('transparent') === true)).toBe(true)
    expect(searches(wrapper)).toHaveLength(17)
  })

  it('旧 Demo 的 17 个 model 初值逐项保持（含 maxlength 的“初始文案”）', async () => {
    const wrapper = mountPage()
    await flush()
    expect(searches(wrapper).map((item) => item.props('modelValue'))).toEqual([
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '初始文案',
      '',
      '',
      '',
      '',
      '',
      '',
      ''
    ])
  })

  it('旧示例 props 映射保持：数字类型、focus、focusWhenClear、disabled/hideCancel、三 variant', () => {
    const list = searches(mountPage())
    expect(list[1].props('type')).toBe('number')
    expect(list[1].props('placeholder')).toBe('请输入手机号')
    expect(list[2].props('focus')).toBe(true)
    expect(list[3].props('focusWhenClear')).toBe(true)
    expect(list[4].props('disabled')).toBe(true)
    expect(list[4].props('hideCancel')).toBe(true)
    expect(list[5].props('variant')).toBe('plain')
    expect(list[6].props('variant')).toBe('filled')
    expect(list[7].props('variant')).toBe('light')
    expect(list[8].props('placeholderLeft')).toBe(true)
    expect(list[9].props('maxlength')).toBe(4)
    expect(list[10].props('placeholder')).toBe('请输入订单号/订单名称')
    expect(list[10].props('cancelTxt')).toBe('搜索')
  })

  it('居中 cover、实际输入与右侧文案保持旧文案', () => {
    const wrapper = mountPage()
    const list = searches(wrapper)
    expect(list[0].find('.wd-search__placeholder-txt').text()).toBe('搜索')
    expect(list[0].find('.wd-search__cancel').text()).toBe('取消')
    expect(list[1].find('.wd-search__placeholder-txt').text()).toBe('请输入手机号')
    expect(list[9].find('.wd-search__placeholder-txt').text()).toBe('搜索')
    expect(list[10].find('.wd-search__cancel').text()).toBe('搜索')
  })

  it('真实 Popover 接管左侧插槽：菜单三项、选择后更新文案并自行收起', async () => {
    vi.useFakeTimers()
    const wrapper = mountPage()
    expect(popovers(wrapper)).toHaveLength(2)
    const [typePopover] = popovers(wrapper)
    expect(typePopover.props('mode')).toBe('menu')
    expect(typePopover.props('content')).toEqual([{ content: '全部' }, { content: '订单号' }, { content: '退款单号' }])
    expect(typePopover.props('modelValue')).toBe(false)
    expect(wrapper.get('.page-search__type-text').text()).toBe('全部')

    // prefix 菜单与同一 Search 的输入值互不干扰。
    const prefixSearch = searches(wrapper)[11]
    await prefixSearch.get('.wd-search__cover').trigger('click')
    await vi.advanceTimersByTimeAsync(133)
    prefixSearch.get('input').element.dispatchEvent(new CustomEvent('input', { detail: { value: '订单' } }))
    await nextTick()
    expect(prefixSearch.props('modelValue')).toBe('订单')

    await wrapper.get('.page-search__type').trigger('click')
    expect(typePopover.emitted('update:modelValue')?.at(-1)?.[0]).toBe(true)
    expect(
      wrapper
        .findAll('.wd-popover__menu-item')
        .slice(0, 3)
        .map((item) => item.text())
    ).toEqual(['全部', '订单号', '退款单号'])

    await wrapper.findAll('.wd-popover__menu-item')[1].trigger('click')
    await flush()
    expect(wrapper.get('.page-search__type-text').text()).toBe('订单号')
    expect(prefixSearch.props('modelValue')).toBe('订单')
    expect(typePopover.emitted('update:modelValue')?.at(-1)?.[0]).toBe(false)
  })

  it('筛选 Popover 受控开合：箭头随状态切换，菜单点击与外部点击都收起', async () => {
    const wrapper = mountPage()
    const suffixPopover = popovers(wrapper)[1]
    expect(suffixPopover.props('placement')).toBe('bottom')
    expect(suffixPopover.props('mode')).toBe('menu')
    expect(suffixPopover.props('content')).toEqual([{ content: '气泡文本' }, { content: '气泡文本' }, { content: '气泡文本' }])

    const suffix = wrapper.get('.page-search__suffix')
    expect(suffix.get('.page-search__suffix-text').text()).toBe('筛选条件')
    expect(suffix.findAllComponents(WdIcon)[0].props('name')).toBe('caret-down')

    await suffix.trigger('click')
    await flush()
    expect(suffixPopover.props('modelValue')).toBe(true)
    expect(suffix.findAllComponents(WdIcon)[0].props('name')).toBe('caret-up')
    expect(
      wrapper
        .findAll('.wd-popover__menu-item')
        .slice(3, 6)
        .map((item) => item.text())
    ).toEqual(['气泡文本', '气泡文本', '气泡文本'])

    await wrapper.findAll('.wd-popover__menu-item')[3].trigger('click')
    await flush()
    expect(suffixPopover.props('modelValue')).toBe(false)
    expect(suffix.findAllComponents(WdIcon)[0].props('name')).toBe('caret-down')

    await wrapper.get('.page-search__suffix').trigger('click')
    await flush()
    expect(suffixPopover.props('modelValue')).toBe(true)
    await wrapper.get('.page-search-page').trigger('click')
    await flush()
    expect(suffixPopover.props('modelValue')).toBe(false)
  })

  it('左侧 Popover 也被页面级队列收起，不残留流式面板', async () => {
    const wrapper = mountPage()
    const typePopover = popovers(wrapper)[0]
    await wrapper.get('.page-search__type').trigger('click')
    expect(typePopover.emitted('update:modelValue')?.at(-1)?.[0]).toBe(true)
    await wrapper.get('.page-search-page').trigger('click')
    await flush()
    expect(typePopover.emitted('update:modelValue')?.at(-1)?.[0]).toBe(false)
    expect(wrapper.find('.page-search__menu').exists()).toBe(false)
  })

  it('禁用、取消、清空与搜索仍用 uni.showToast，文案与旧版一致', async () => {
    vi.useFakeTimers()
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    showToast.mockClear()
    const wrapper = mountPage()
    const list = searches(wrapper)

    await list[4].find('.wd-search__block').trigger('click')
    expect(showToast).toHaveBeenLastCalledWith({ title: '禁用状态点击' })

    await list[0].find('.wd-search__cancel').trigger('click')
    expect(showToast).toHaveBeenLastCalledWith({ title: '取消' })

    const basic = list[0]
    await basic.get('.wd-search__cover').trigger('click')
    await vi.advanceTimersByTimeAsync(133)
    basic.get('input').element.dispatchEvent(new CustomEvent('input', { detail: { value: 'abc' } }))
    await nextTick()
    await basic.get('.wd-search__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(33)
    expect(showToast).toHaveBeenLastCalledWith({ title: '清空' })

    log.mockRestore()
  })

  it('基础示例 search 反馈为“搜索”+确认值，change 仍保留（仅记录）', async () => {
    vi.useFakeTimers()
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    showToast.mockClear()
    const wrapper = mountPage()
    const basic = searches(wrapper)[0]
    await basic.get('.wd-search__cover').trigger('click')
    await vi.advanceTimersByTimeAsync(133)
    const input = basic.get('input').element
    input.dispatchEvent(new CustomEvent('input', { detail: { value: 'wot' } }))
    await nextTick()
    input.dispatchEvent(new CustomEvent('confirm', { detail: { value: 'wot' } }))
    await nextTick()
    expect(showToast).toHaveBeenLastCalledWith({ title: '搜索wot' })
    expect(log).toHaveBeenCalledWith('wot')
    log.mockRestore()
  })

  it('input-suffix / suffix / 多插槽组合保留：扫描、筛选、加号图标与 light 包裹层', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.page-search__scan-icon')).toHaveLength(5)
    expect(wrapper.findAll('.page-search__filter-icon')).toHaveLength(3)
    expect(wrapper.findAll('.page-search__plus-icon')).toHaveLength(3)
    expect(wrapper.find('.page-search__light-demo').exists()).toBe(true)
    expect(wrapper.get('.page-search__light-demo').findAllComponents(WdSearch)).toHaveLength(1)
    expect(wrapper.get('.page-search__light-demo').findAllComponents(WdSearch)[0].props('variant')).toBe('light')

    // 扫描图标在 input-suffix 中，筛选/加号在 suffix 中，与旧插槽位置一致。
    const suffixInstance = searches(wrapper)[13]
    expect(suffixInstance.find('.page-search__scan-icon').exists()).toBe(true)
    expect(suffixInstance.find('.page-search__filter-icon').exists()).toBe(false)
  })

  it('左/右 Popover 共用同一页面队列，打开一个会关闭另一个', async () => {
    const wrapper = mountPage()
    const [typePopover, suffixPopover] = popovers(wrapper)
    await wrapper.get('.page-search__type').trigger('click')
    await wrapper.get('.page-search__suffix').trigger('click')
    await flush()
    expect(typePopover.emitted('update:modelValue')?.at(-1)?.[0]).toBe(false)
    expect(suffixPopover.props('modelValue')).toBe(true)
  })
})
