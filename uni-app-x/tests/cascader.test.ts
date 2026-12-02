import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdCascader from '../uni_modules/wot-ui-x/components/wd-cascader/wd-cascader.vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import WdTabs from '../uni_modules/wot-ui-x/components/wd-tabs/wd-tabs.vue'
import WdTab from '../uni_modules/wot-ui-x/components/wd-tab/wd-tab.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { resolveListHeight } from '../uni_modules/wot-ui-x/components/wd-cascader/list-height'
import type { CascaderExpose, CascaderOption } from '../uni_modules/wot-ui-x/components/wd-cascader/types'

const hooks = vi.hoisted(() => ({ hide: [] as (() => void)[], show: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onHide: (callback: () => void) => hooks.hide.push(callback),
  onShow: (callback: () => void) => hooks.show.push(callback),
  onResize: () => {}
}))
enableAutoUnmount(afterEach)
const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction'],
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  }
})
const global = { stubs: { 'scroll-view': ScrollView } }
const data = [
  { value: 0, text: '父级', tip: '提示', children: [{ value: 1, text: '叶子' }] },
  { value: 'disabled', text: '禁用', disabled: true }
]
const settle = async () => {
  for (let index = 0; index < 20; index++) await nextTick()
}
const mountCascader = (props: Record<string, unknown> = {}) =>
  mount(WdCascader, { props: { options: data, visible: true, ...props }, global, attachTo: document.body })
const api = (wrapper: VueWrapper<any>) => wrapper.vm as unknown as CascaderExpose
const clickOption = async (wrapper: VueWrapper<any>, tabIndex: number, index: number) => {
  await wrapper.findAllComponents(WdTab)[tabIndex].findAll('.wd-cascader__list-item')[index].trigger('click')
  await settle()
}

beforeEach(() => {
  hooks.hide.length = hooks.show.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('Cascader 真实 ActionSheet/Tabs/Tab 组合（Vue DOM 适配）', () => {
  it('微信固定行高变化通过列的循环键重建原生滚动容器', async () => {
    const wrapper = mountCascader({ virtual: true, virtualItemHeight: 48 })
    await settle()
    const initialTab = wrapper.findComponent(WdTab).element
    await wrapper.setProps({ virtualItemHeight: 50 })
    await settle()
    const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
    expect(wrapper.findComponent(WdTab).element === initialTab).toBe(!isWeixin)
    expect(wrapper.find('.wd-cascader__list-item').exists()).toBe(true)
  })

  it('lazy loading 遮罩阻止触摸冒泡和默认行为，加载完成恢复列表', async () => {
    const requests: Array<(items: CascaderOption[]) => void> = []
    const wrapper = mountCascader({
      options: [],
      lazyLoad: (_p: unknown, _i: number, resolve: (items: CascaderOption[]) => void) => requests.push(resolve)
    })
    await settle()
    const bubbled = vi.fn()
    document.body.addEventListener('touchmove', bubbled)
    try {
      const event = new Event('touchmove', { bubbles: true, cancelable: true })
      wrapper.get('.wd-cascader__loading').element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      expect(bubbled).not.toHaveBeenCalled()
      requests.at(-1)!([{ value: 'ready', text: '已加载', isLeaf: true }])
      await settle()
      expect(wrapper.find('.wd-cascader__loading').exists()).toBe(false)
      expect(wrapper.get('.wd-cascader__list-item').text()).toBe('已加载')
    } finally {
      document.body.removeEventListener('touchmove', bubbled)
    }
  })
  it.runIf((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin')('微信完整渲染固定高度行并保留末项确认', async () => {
    const options = Array.from({ length: 1000 }, (_, value) => ({ value, text: `选项${value}`, isLeaf: true }))
    const wrapper = mountCascader({ options, virtual: true, virtualItemHeight: 48 })
    await settle()
    expect(wrapper.findAll('.wd-cascader__list-item')).toHaveLength(1000)
    wrapper.find('.wd-cascader__list').element.dispatchEvent(new CustomEvent('scroll', { detail: { scrollTop: 4800 } }))
    await settle()
    const items = wrapper.findAll('.wd-cascader__list-item')
    expect(items).toHaveLength(1000)
    expect(items[0].attributes('style')).toContain('height: 48px')
    expect(items[999].text()).toBe('选项999')
    await items[999].trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ value: 999 })
  })

  it.runIf((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin')('万项级联列窗口有界，滚动后的点击仍使用完整列下标', async () => {
    const options = Array.from({ length: 10000 }, (_, value) => ({ value, text: `选项${value}` }))
    const wrapper = mountCascader({ options, virtual: true, virtualItemHeight: 48 })
    await settle()
    expect(wrapper.findAll('.wd-cascader__list-item').length).toBeLessThanOrEqual(13)
    wrapper.find('.wd-cascader__list').element.dispatchEvent(new CustomEvent('scroll', { detail: { scrollTop: 4800 } }))
    await settle()
    expect(wrapper.findAll('.wd-cascader__list-item')[0].text()).toBe('选项98')
    await wrapper.findAll('.wd-cascader__list-item')[0].trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')?.at(-1)?.[0]).toMatchObject({ value: 98 })
  })
  it('普通模式显式提供关闭图标，切换任意级模式后提供完整确认按钮', async () => {
    const wrapper = mountCascader()
    await settle()
    const close = wrapper.findAllComponents(WdIcon).find((icon) => icon.props('name') === 'close')!
    expect(close.exists()).toBe(true)
    close.vm.$emit('click')
    await settle()
    expect(wrapper.emitted('update:visible')).toContainEqual([false])
    expect(wrapper.emitted('close')).toHaveLength(1)
    await wrapper.setProps({ visible: false, checkStrictly: true })
    await wrapper.setProps({ visible: true })
    await settle()
    expect(wrapper.get('.wd-cascader__action-confirm').text()).toBe('确认')
    expect(wrapper.get('.wd-cascader__action').attributes('style')).toContain('right: 0px')
  })
  it('默认关闭；open/close 幂等，初始化不派发 close', async () => {
    const wrapper = mountCascader({ visible: false })
    await settle()
    expect(wrapper.emitted('close')).toBeUndefined()
    api(wrapper).open()
    api(wrapper).open()
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    api(wrapper).close()
    api(wrapper).close()
    await settle()
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })
  it('默认文案、禁用提示、数字零与叶子确认，确认不冒充取消', async () => {
    const wrapper = mountCascader()
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('title')).toBe('请选择')
    expect(wrapper.find('.wd-cascader__list-item-tip').text()).toBe('提示')
    await clickOption(wrapper, 0, 1)
    expect(wrapper.findAllComponents(WdTab)).toHaveLength(1)
    await clickOption(wrapper, 0, 0)
    expect(wrapper.findComponent(WdTabs).props('modelValue')).toBe(1)
    await clickOption(wrapper, 1, 0)
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({ value: 1, selectedOptions: [{ value: 0 }, { value: 1 }] })
    expect(wrapper.emitted('close')).toBeUndefined()
  })
  it('真实导航点击回到祖先，列标题和面板随外部模型改变', async () => {
    const wrapper = mountCascader({ modelValue: 1 })
    await settle()
    expect(wrapper.findAll('.wd-tabs__title').map((item) => item.text())).toEqual(['父级', '叶子'])
    await wrapper.findAll('.wd-tabs__nav-item')[0].trigger('click')
    await settle()
    expect(wrapper.findComponent(WdTabs).props('modelValue')).toBe(0)
    await wrapper.setProps({ modelValue: '' })
    await settle()
    expect(wrapper.findAllComponents(WdTab)).toHaveLength(1)
    expect(wrapper.findAll('.wd-tabs__title').map((item) => item.text())).toEqual(['请选择'])
  })
  it('数据与模型深层变化重建，不保留移除的选项', async () => {
    const values = ref<(string | number)[]>([0, 1])
    const options = ref(data.map((item) => ({ ...item })))
    const Host = defineComponent({ setup: () => () => h(WdCascader, { options: options.value, modelValue: values.value, visible: true }) })
    const host = mount(Host, { global })
    await settle()
    const wrapper = host.findComponent(WdCascader)
    values.value.splice(0, 2)
    await settle()
    expect(wrapper.findAllComponents(WdTab)).toHaveLength(1)
    options.value[0].text = '新标题'
    await settle()
    expect(wrapper.text()).toContain('新标题')
  })
  it('任意级父节点手动确认；自定义确认文案', async () => {
    const wrapper = mountCascader({ checkStrictly: true, confirmText: '使用此级' })
    await settle()
    await clickOption(wrapper, 0, 0)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.find('.wd-cascader__action-confirm').text()).toBe('使用此级')
    await wrapper.find('.wd-cascader__action').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[0]])
  })
  it('弹层与指示线属性有效透传，只有一个层级也能横向浏览标题', async () => {
    const wrapper = mountCascader({
      title: '地址',
      zIndex: 80,
      safeAreaInsetBottom: false,
      closeOnClickModal: false,
      lineWidth: 40,
      lineHeight: 3,
      lineTheme: 'dot',
      customClass: 'my-cascader',
      customStyle: 'margin-top:2px;'
    })
    await settle()
    expect(wrapper.classes()).toContain('my-cascader')
    expect(wrapper.attributes('style')).toContain('margin-top: 2px')
    expect(wrapper.findComponent(WdActionSheet).props()).toMatchObject({
      title: '地址',
      zIndex: 80,
      safeAreaInsetBottom: false,
      closeOnClickModal: false
    })
    const tabs = wrapper.getComponent(WdTabs)
    expect(tabs.props()).toMatchObject({ lineWidth: 40, lineHeight: 3, lineTheme: 'dot', slidable: 'always' })
    expect(tabs.attributes('slidable')).toBeUndefined()
    expect(tabs.findAll('.wd-tabs__title')).toHaveLength(1)
    const nav = tabs.findAllComponents(ScrollView).find((scroll) => scroll.classes().includes('wd-tabs__scroller'))
    expect(nav?.props('direction')).toBe('horizontal')
  })
  it('首次入场前静态回显已选路径，入场完成后开启层级切换动画', async () => {
    const wrapper = mountCascader({ modelValue: 1 })
    await settle()
    const tabs = wrapper.getComponent(WdTabs)
    expect(tabs.props()).toMatchObject({ animated: false, modelValue: 1 })
    expect(tabs.findAll('.wd-tabs__title').map((title) => title.text())).toEqual(['父级', '叶子'])

    wrapper.getComponent(WdActionSheet).vm.$emit('after-enter')
    await settle()
    expect(tabs.props()).toMatchObject({ animated: true, modelValue: 1 })
    await tabs.get('.wd-tabs__nav-item').trigger('click')
    await settle()
    expect(tabs.props('modelValue')).toBe(0)
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })
  it('关闭按钮只派发一次 close，丢弃未确认路径，重开按 model 回显', async () => {
    const wrapper = mountCascader()
    await settle()
    await clickOption(wrapper, 0, 0)
    await wrapper.find('.wd-action-sheet__close').findComponent({ name: 'wd-icon' }).trigger('click')
    await settle()
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    api(wrapper).open()
    await settle()
    expect(wrapper.findAll('.wd-tabs__title').map((item) => item.text())).toEqual(['请选择'])
  })
  it('rootPortal=true 缺宿主有真实诊断，不伪装为页内打开', async () => {
    const wrapper = mountCascader({ rootPortal: true })
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('rootPortal')).toBe(true)
    expect(wrapper.find('.wd-cascader__list').exists()).toBe(false)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('missing-provider'))
  })
  it('加载遮罩与列表直接同层，加载禁滚并防止旧关闭动画干扰重开', async () => {
    const requests: ((items: CascaderOption[]) => void)[] = []
    const wrapper = mountCascader({
      options: [],
      lazyLoad: (_parent: unknown, _index: number, resolve: (typeof requests)[number]) => requests.push(resolve)
    })
    await settle()
    const list = wrapper.find('.wd-cascader__list')
    expect(wrapper.find('.wd-cascader__loading').element.parentElement).toBe(wrapper.findComponent(WdTabs).element.parentElement)
    expect((wrapper.get('.wd-cascader__loading').element as HTMLElement).style.height).toBe((list.element as HTMLElement).style.height)
    expect(wrapper.get('.wd-cascader__panel').getComponent(ScrollView).props('direction')).toBe('none')
    api(wrapper).close()
    api(wrapper).open()
    wrapper.findComponent(WdActionSheet).vm.$emit('after-leave')
    requests[1]([{ value: 'new', text: '新根' }])
    requests[0]([{ value: 'old', text: '旧根' }])
    await settle()
    expect(wrapper.text()).toContain('新根')
    expect(wrapper.text()).not.toContain('旧根')
    expect(wrapper.get('.wd-cascader__panel').getComponent(ScrollView).props('direction')).toBe('vertical')
  })
  it.each(['close', 'model', 'hide', 'portal', 'unmount'])('Promise 确认在 %s 后失效', async (action) => {
    let resolve!: (allowed: boolean) => void
    const wrapper = mountCascader({
      modelValue: 1,
      checkStrictly: true,
      beforeConfirm: () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    })
    await settle()
    await wrapper.find('.wd-cascader__action').trigger('click')
    if (action === 'close') {
      api(wrapper).close()
      api(wrapper).open()
    }
    if (action === 'model') await wrapper.setProps({ modelValue: 0 })
    if (action === 'portal') await wrapper.setProps({ rootPortal: true })
    if (action === 'hide') hooks.hide.forEach((callback) => callback())
    if (action === 'unmount') wrapper.unmount()
    resolve(true)
    await flushPromises()
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    if (action !== 'unmount') wrapper.unmount()
  })
  it('加载期间隐藏取消请求，恢复后重载，卸载丢弃回调', async () => {
    const requests: ((items: CascaderOption[]) => void)[] = []
    const wrapper = mountCascader({
      options: [],
      lazyLoad: (_parent: unknown, _index: number, resolve: (typeof requests)[number]) => requests.push(resolve)
    })
    await settle()
    hooks.hide.forEach((callback) => callback())
    requests[0]([{ value: 'hidden', text: '隐藏结果' }])
    hooks.show.forEach((callback) => callback())
    await settle()
    expect(requests).toHaveLength(2)
    wrapper.unmount()
    requests[1]([])
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })
  it('基础主题变更同步文字、选中色和确认色，明确消费本地令牌', async () => {
    const primary = ref('#123456')
    const Host = defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { themeVars: { primary6: primary.value } }, () =>
          h(WdCascader, { options: data, modelValue: 0, visible: true, checkStrictly: true })
        )
    })
    const host = mount(Host, { global })
    await settle()
    expect(host.find('.wd-cascader__list-item-label').attributes('style')).toContain('rgb(18, 52, 86)')
    primary.value = '#654321'
    await settle()
    expect(host.find('.wd-cascader__action-confirm').attributes('style')).toContain('rgb(101, 67, 33)')
    expect(resolveTheme('dark')['cascader-bg']).not.toBe(resolveTheme('light')['cascader-bg'])
  })
  it('列表高度按 n-1 缩放并保留单位，组件令牌读取优先于基础回退', () => {
    const theme = resolveTheme('light', { n1: '2rpx' })
    expect(resolveListHeight(theme['cascader-list-height'])).toBe('672rpx')
    expect(resolveListHeight(resolveTheme('light', { n1: '2rpx', cascaderListHeight: '240px' })['cascader-list-height'])).toBe('240px')
  })
  it('主题列表高度更新固定行窗口，非 px 高度回退完整列表', async () => {
    const height = ref('calc(2 * 48px)')
    const options = Array.from({ length: 30 }, (_, value) => ({ value, text: `选项${value}` }))
    const Host = defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { themeVars: { cascaderListHeight: height.value } }, () =>
          h(WdCascader, { options, visible: true, virtual: true, virtualItemHeight: 48 })
        )
    })
    const host = mount(Host, { global })
    const rows = () => host.findAll('.wd-cascader__list-item')
    const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
    await settle()
    expect(host.get('.wd-cascader__panel').attributes('style')).toContain('height: 96px')
    expect(rows()).toHaveLength(isWeixin ? 30 : 4)

    height.value = '192px'
    await settle()
    expect(host.get('.wd-cascader__panel').attributes('style')).toContain('height: 192px')
    expect(rows()).toHaveLength(isWeixin ? 30 : 6)

    height.value = 'calc(2 * 48rpx)'
    await settle()
    expect(rows()).toHaveLength(30)
  })
  it('生成的组件令牌通过 Provider 覆盖和撤销后恢复语义色及原生高度', async () => {
    const override = ref(true)
    const Host = defineComponent({
      setup: () => () =>
        h(
          WdConfigProvider,
          {
            themeVars: override.value
              ? { primary6: '#123456', cascaderConfirmColor: '#abcdef', cascaderListHeight: '240px' }
              : { primary6: '#123456' }
          },
          () => h(WdCascader, { options: data, visible: true, checkStrictly: true })
        )
    })
    const host = mount(Host, { global })
    await settle()
    expect(host.get('.wd-cascader__panel').attributes('style')).toContain('height: 240px')
    expect(host.get('.wd-cascader__action-confirm').attributes('style')).toContain('rgb(171, 205, 239)')
    override.value = false
    await settle()
    expect(host.get('.wd-cascader__panel').attributes('style')).toContain('height: 336px')
    expect(host.get('.wd-cascader__action-confirm').attributes('style')).toContain('rgb(18, 52, 86)')
  })
})
