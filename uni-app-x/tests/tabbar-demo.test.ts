import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import TabbarPage from '../pages/tabbar/index.uvue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  props: ['direction'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub }
}

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage() {
  return mount(TabbarPage, { global: pageGlobal })
}

function tabbars(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAll('.wd-tabbar')
}

/** 每个 Tabbar 当前激活项的标题；凸起项没有标题时为空。 */
function activeTitleOfBar(bar: ReturnType<typeof tabbars>[number]): string {
  const active = bar
    .findAll('.wd-tabbar-item')
    .filter((item) => item.find('.wd-tabbar-item__body-title').exists() && item.find('.wd-tabbar-item__body-title').classes().includes('is-active'))
  return active.map((item) => item.find('.wd-tabbar-item__body-title').text()).join(',')
}

function activeTitles(wrapper: ReturnType<typeof mountPage>): string[] {
  return tabbars(wrapper).map((bar) => activeTitleOfBar(bar))
}

function activeTitleAt(wrapper: ReturnType<typeof mountPage>, index: number): string {
  return activeTitleOfBar(tabbars(wrapper)[index])
}

function dialogPopup(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAllComponents(WdPopup).find((item) => item.props('customClass') === 'wd-dialog')
}

const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {})
const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
const showToast = vi.fn()

beforeEach(() => {
  consoleLog.mockClear()
  consoleWarn.mockClear()
  showToast.mockClear()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  vi.useFakeTimers()
  const query = {
    in: () => query,
    select: () => ({ boundingClientRect: () => query }),
    exec: (done: (rects: unknown) => void) => done([{ width: 320, height: 67 }])
  }
  vi.stubGlobal('uni', {
    createSelectorQuery: () => query,
    onWindowResize: () => {},
    offWindowResize: () => {},
    showToast,
    navigateTo: vi.fn()
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Tabbar Demo 结构与旧版逐项对应', () => {
  it('10 个 Tabbar 分组顺序、标题与初值保持旧版', async () => {
    const wrapper = mountPage()
    await settle()
    expect(tabbars(wrapper).length).toBe(10)

    const titles = wrapper.findAll('.demo-group__title').map((item) => item.text())
    expect(titles).toEqual(['组件类型', '组件状态', '组件变体', '组件样式', '特殊样式', 'uni-app x 扩展与验证'])

    const itemTitles = wrapper.findAll('.demo-group-item__title').map((item) => item.text())
    expect(itemTitles).toEqual([
      '基础用法',
      '通过名称匹配',
      '徽标提示',
      '悬浮标签栏',
      '自定义图标',
      '自定义颜色',
      '监听切换事件',
      '默认插槽',
      '异步确认',
      '固定底部',
      '第十一轮边界验收'
    ])

    expect(activeTitles(wrapper)).toEqual([
      '分类', // 基础用法 tabbar0=1
      '首页', // 通过名称匹配 tabbar1='home'
      '我的', // 徽标提示 tabbar2=2
      '相册', // 悬浮标签栏 tabbar3=2
      '分类', // 自定义图标 tabbar4=1
      '分类', // 自定义颜色 tabbar5=1
      '分类', // 监听切换事件 tabbar6=1
      '分类', // 默认插槽 tabbar8=1
      '分类', // 异步确认 tabbar9=1
      '分类' // 固定底部 tabbar7=1
    ])
  })

  it('徽标数据：点状、2、30、99+ 与旧版一致', async () => {
    const wrapper = mountPage()
    await settle()
    const bar = tabbars(wrapper)[2]
    const badges = bar.findAll('.wd-badge__text').map((item) => item.text())
    expect(badges).toEqual(['2', '30', '99+'])
    // 第一项 is-dot 只渲染圆点，不渲染文本。
    expect(bar.findAll('.wd-badge__content').length).toBe(4)
  })

  it('固定底部示例带 placeholder、safe、bordered 且占位高度来自测量', async () => {
    const wrapper = mountPage()
    await settle()
    const fixed = tabbars(wrapper)[9]
    const outer = fixed.element.parentElement as HTMLElement
    expect(outer.className).toContain('wd-tabbar__wrapper')
    expect((outer as HTMLElement).style.height).toBe('67px')
    expect(fixed.classes()).toContain('wd-tabbar--fixed')
    expect(fixed.classes()).toContain('wd-tabbar--safe')
    expect(fixed.find('.wd-tabbar__border').exists()).toBe(true)
  })

  it('页面挂载真实 Dialog 与 Toast 宿主，不再使用自制遮罩/局部状态', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findComponent(WdDialog).exists()).toBe(true)
    expect(wrapper.findComponent(WdToast).exists()).toBe(true)
    expect(wrapper.find('.page-tabbar__publish').exists()).toBe(false)
    expect(wrapper.find('.page-tabbar__status').exists()).toBe(false)
  })
})

describe('Tabbar Demo 交互', () => {
  it('基础用法点击切换选中项并触发 change', async () => {
    const wrapper = mountPage()
    await settle()
    const items = tabbars(wrapper)[0].findAll('.wd-tabbar-item')
    await items[0].trigger('click')
    await settle()
    expect(items[0].getComponent(WdIcon).props('name')).toBe('home-fill')
    await items[2].trigger('click')
    await settle()
    expect(items[0].getComponent(WdIcon).props('name')).toBe('home')
    expect(activeTitleAt(wrapper, 0)).toBe('我的')
    expect(consoleLog).toHaveBeenCalled()
  })

  it('监听切换事件用真实 Toast 显示选中标签', async () => {
    const wrapper = mountPage()
    await settle()
    await tabbars(wrapper)[6].findAll('.wd-tabbar-item')[3].trigger('click')
    await settle()
    expect(activeTitleAt(wrapper, 6)).toBe('相册')
    expect(wrapper.get('.wd-toast__msg').text()).toBe('选中标签:3')
  })

  it('1000ms 异步确认：先弹 loading Toast，到时才切换', async () => {
    const wrapper = mountPage()
    await settle()
    await tabbars(wrapper)[8].findAll('.wd-tabbar-item')[2].trigger('click')
    await settle()
    expect(showToast).toHaveBeenLastCalledWith({ title: 'Loading...', icon: 'loading' })
    expect(activeTitleAt(wrapper, 8)).toBe('分类')

    vi.advanceTimersByTime(999)
    await settle()
    expect(activeTitleAt(wrapper, 8)).toBe('分类')

    vi.advanceTimersByTime(1)
    await settle()
    expect(activeTitleAt(wrapper, 8)).toBe('我的')
  })

  it('默认插槽：点击凸起入口弹出真实 Dialog 并拒绝切换，确定后关闭', async () => {
    const wrapper = mountPage()
    await settle()
    const bar = tabbars(wrapper)[7]
    expect(bar.find('.page-tabbar__raised-button').exists()).toBe(true)
    const raised = bar.findAll('.wd-tabbar-item')[2]
    expect(raised.find('.wd-tabbar-item__body').exists()).toBe(false)

    await raised.trigger('click')
    await settle()
    expect(wrapper.find('.wd-dialog').exists()).toBe(true)
    expect(wrapper.get('.wd-dialog__title-text').text()).toBe('发布动态')
    expect(wrapper.get('.wd-dialog__content-text').text()).toBe('选择你要发布的内容类型')
    expect(wrapper.find('.wd-dialog__img').attributes('src')).toBe('https://wot-ui.cn/assets/panda.jpg')
    expect(dialogPopup(wrapper)?.props('modelValue')).toBe(true)
    // 切换被阻止，第二项仍为选中。
    expect(activeTitleAt(wrapper, 7)).toBe('分类')

    // Dialog 的确定按钮由 WdButton 的原生叶子节点承接真实点击。
    await wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__native').trigger('click')
    await settle()
    expect(dialogPopup(wrapper)?.props('modelValue')).toBe(false)
  })

  it('默认插槽的普通项返回 true：不弹 Dialog 且正常切换', async () => {
    const wrapper = mountPage()
    await settle()
    await tabbars(wrapper)[7].findAll('.wd-tabbar-item')[1].trigger('click')
    await settle()
    expect(wrapper.find('.wd-dialog__title-text').exists()).toBe(false)
    expect(activeTitleAt(wrapper, 7)).toBe('分类')
  })

  it('离页时清理异步计时器，不再保留 Loading 状态', async () => {
    const wrapper = mountPage()
    await settle()
    await tabbars(wrapper)[8].findAll('.wd-tabbar-item')[2].trigger('click')
    await settle()
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
