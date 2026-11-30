import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdDropMenu from '../uni_modules/wot-ui-x/components/wd-drop-menu/wd-drop-menu.vue'
import WdDropMenuItem from '../uni_modules/wot-ui-x/components/wd-drop-menu-item/wd-drop-menu-item.vue'
import WdSlider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'
import WdSortButton from '../uni_modules/wot-ui-x/components/wd-sort-button/wd-sort-button.vue'
import DropMenuPage from '../pages/drop-menu/index.uvue'
import {
  DROP_MENU_ALL,
  DROP_MENU_COMPREHENSIVE,
  DROP_MENU_FILTER,
  DROP_MENU_GROUP_TITLES,
  DROP_MENU_ITEM_TITLES,
  DROP_MENU_LONG,
  DROP_MENU_LONG_OPTIONS,
  DROP_MENU_MAP,
  DROP_MENU_NEW,
  DROP_MENU_TIP,
  createDropMenuDemo
} from '../pages/drop-menu/demo-state'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const ScrollView = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const pageGlobal = { components: { 'scroll-view': ScrollView } }

const menuRect = { top: 100, bottom: 148, width: 390, height: 48 }

beforeEach(() => {
  vi.useFakeTimers()
  pageHooks.show.length = pageHooks.hide.length = pageHooks.unload.length = 0
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let selector = ''
      let callback: ((rect: unknown) => void) | undefined
      const query = {
        in() {
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect(value: (rect: unknown) => void) {
          callback = value
          return query
        },
        exec() {
          if (!callback) return
          callback(selector.includes('wot-drop-menu-x-') ? menuRect : { width: 390, height: 800 })
        }
      }
      return query
    },
    getWindowInfo: () => ({ windowHeight: 800 })
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function finish(ms = 200) {
  await vi.advanceTimersByTimeAsync(ms)
  await settle(4)
}

function mountPage() {
  return mount(DropMenuPage, { global: pageGlobal, attachTo: document.body })
}

function titleTexts(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-drop-menu__option-title-text').map((node) => node.text())
}

async function openByTitle(wrapper: ReturnType<typeof mount>, text: string) {
  const index = titleTexts(wrapper).indexOf(text)
  expect(index).toBeGreaterThanOrEqual(0)
  await wrapper.findAll('.wd-drop-menu__option')[index].trigger('click')
  await settle()
}

describe('DropMenu Demo 旧页对齐', () => {
  it('保留旧版五个分组和七个正式示例，诊断排在正式示例之后', async () => {
    const wrapper = mountPage()
    await settle()
    const groups = wrapper.findAllComponents(DemoGroup)
    expect(groups.map((group) => group.props('title'))).toEqual([...DROP_MENU_GROUP_TITLES, 'uni-app x 扩展与验证'])
    const items = wrapper.findAllComponents(DemoGroupItem)
    expect(items.map((item) => item.props('title'))).toEqual([
      ...DROP_MENU_ITEM_TITLES,
      'rootPortal、层级与自定义高度',
      '无遮罩',
      '遮罩不关闭',
      '长列表、0 与空字符串'
    ])
  })

  it('七个正式菜单的初值与标题对应旧 Demo：value1=1，其余选择值为 0', async () => {
    const wrapper = mountPage()
    await settle()
    const officialMenus = wrapper.findAllComponents(WdDropMenu).slice(0, 7)
    expect(officialMenus).toHaveLength(7)
    // 基本、禁用、异步、自定义菜单、图标、向上、向上自定义内容的顺序。
    expect(titleTexts(wrapper).slice(0, 11)).toEqual([
      DROP_MENU_NEW,
      DROP_MENU_COMPREHENSIVE,
      DROP_MENU_ALL,
      DROP_MENU_COMPREHENSIVE,
      DROP_MENU_ALL,
      DROP_MENU_ALL,
      DROP_MENU_MAP,
      DROP_MENU_ALL,
      DROP_MENU_COMPREHENSIVE,
      DROP_MENU_ALL,
      DROP_MENU_FILTER
    ])
  })

  it('选项数组保留长标题、tip 与旧顺序；禁用项拒绝标题点击', async () => {
    const wrapper = mountPage()
    await settle()
    const items = wrapper.findAllComponents(WdDropMenuItem)
    expect(items[0].props('options')).toEqual([
      { label: DROP_MENU_ALL, value: 0 },
      { label: DROP_MENU_NEW, value: 1, tip: DROP_MENU_TIP },
      { label: DROP_MENU_LONG, value: 2 }
    ])
    expect(items[2].props('disabled')).toBe(true)

    // 禁用的第一项点击不展开。
    await wrapper.findAll('.wd-drop-menu__option')[2].trigger('click')
    await settle()
    expect((items[2].vm as { getShowPop: () => boolean }).getShowPop()).toBe(false)
  })

  it('自定义菜单与 SortButton 并排，标题、图标尺寸和只读入参一致', async () => {
    const wrapper = mountPage()
    await settle()
    const sortButton = wrapper.findComponent(WdSortButton)
    expect(sortButton.props('title')).toBe('上架时间')
    expect(sortButton.props('modelValue')).toBe(0)

    const iconItem = wrapper.findAllComponents(WdDropMenuItem).find((item) => item.props('title') === DROP_MENU_MAP)
    expect(iconItem?.props('icon')).toBe('location')
    expect(iconItem?.props('iconSize')).toBe('14px')
  })

  it('两个向上示例保留 direction=up；自定义内容含 Slider=30、两个 Cell 与确认按钮', async () => {
    const wrapper = mountPage()
    await settle()
    const upMenus = wrapper.findAllComponents(WdDropMenu).filter((menu) => menu.props('direction') === 'up')
    expect(upMenus).toHaveLength(2)

    // 自定义内容位于默认插槽，展开后才挂载。
    await openByTitle(wrapper, DROP_MENU_FILTER)
    await finish(200)
    const slider = wrapper.findComponent(WdSlider)
    expect(slider.props('modelValue')).toBe(30)
    expect(wrapper.findAllComponents(WdCell)).toHaveLength(2)
    const confirm = wrapper.findAllComponents(WdButton).find((button) => button.text().includes('主要按钮'))
    expect(confirm).toBeTruthy()
  })

  it('opened 后调用 Slider.initSlider，确认按钮调用当前菜单 close', async () => {
    const wrapper = mountPage()
    await settle()
    const filterItem = wrapper.findAllComponents(WdDropMenuItem).find((item) => item.props('title') === DROP_MENU_FILTER)!
    const itemInstance = filterItem.vm as unknown as { $: { exposed: { close: () => void } } }
    const close = vi.fn(itemInstance.$.exposed.close)
    itemInstance.$.exposed.close = close

    await openByTitle(wrapper, DROP_MENU_FILTER)
    await finish(200)
    const sliderInstance = wrapper.findComponent(WdSlider).vm as unknown as { $: { exposed: { initSlider: () => void } } }
    const initSlider = vi.fn(sliderInstance.$.exposed.initSlider)
    sliderInstance.$.exposed.initSlider = initSlider
    // 面板已挂载后由组件 opened 事件驱动页面重新测量 Slider。
    ;(filterItem.vm as unknown as { $emit: (event: string) => void }).$emit('opened')
    await settle()
    expect(initSlider).toHaveBeenCalled()

    const confirm = wrapper.findAllComponents(WdButton).find((button) => button.text().includes('主要按钮'))!
    await confirm.find('button').trigger('click')
    await settle()
    expect(close).toHaveBeenCalled()
  })

  it('选择选项仍写回父级值并记录最近 change', async () => {
    const wrapper = mountPage()
    await settle()
    const firstMenu = wrapper.findAllComponents(WdDropMenu)[0]
    await firstMenu.findAll('.wd-drop-menu__option')[0].trigger('click')
    await settle(40)
    const item = firstMenu.findComponent(WdDropMenuItem)
    expect((item.vm as { getShowPop: () => boolean }).getShowPop()).toBe(true)
    expect(firstMenu.find('.wd-drop-item__popup').exists()).toBe(true)
    const options = firstMenu.findAll('.wd-drop-item__option')
    expect(options).toHaveLength(3)
    await options[0].trigger('click')
    await settle()
    expect(wrapper.text()).toContain('最近 change：0')
  })
})

describe('DropMenu Demo 诊断示例', () => {
  it('rootPortal 诊断项带外移、30 层级、240px 高度和自定义类', async () => {
    const wrapper = mountPage()
    await settle()
    const portalItem = wrapper.findAllComponents(WdDropMenuItem).find((item) => item.props('rootPortal') === true)
    expect(portalItem).toBeTruthy()
    expect(portalItem!.props('popupHeight')).toBe('240px')
    expect(portalItem!.props('customPopupClass')).toBe('page-drop-menu__portal-popup')
    const menu = wrapper.findAllComponents(WdDropMenu).find((item) => item.props('zIndex') === 30)
    expect(menu).toBeTruthy()
  })

  it('modal=false 与 closeOnClickModal=false 分别进入对应组件', async () => {
    const wrapper = mountPage()
    await settle()
    const menus = wrapper.findAllComponents(WdDropMenu)
    expect(menus.some((menu) => menu.props('modal') === false)).toBe(true)
    expect(menus.some((menu) => menu.props('closeOnClickModal') === false)).toBe(true)
  })

  it('长列表诊断保留 0 与空字符串，初值空字符串显示对应标题', async () => {
    const wrapper = mountPage()
    await settle()
    expect(DROP_MENU_LONG_OPTIONS).toHaveLength(12)
    expect(DROP_MENU_LONG_OPTIONS[0]).toEqual({ label: '空字符串', value: '' })
    expect(DROP_MENU_LONG_OPTIONS[1]).toEqual({ label: '零', value: 0 })
    expect(wrapper.text()).toContain('空字符串')
  })
})

describe('DropMenu Demo 异步开关', () => {
  it('确认弹窗 resolve 时允许切换，reject 时拒绝', async () => {
    let resolveConfirm!: () => void
    let rejectConfirm!: () => void
    const confirm = vi.fn(
      () =>
        new Promise<never>((resolve, reject) => {
          resolveConfirm = () => resolve({ action: 'confirm' } as never)
          rejectConfirm = () => reject({ action: 'cancel' } as never)
        })
    )
    const demo = createDropMenuDemo({ dialog: { confirm: confirm as never } })

    const opening = demo.handleBeforeToggle({ status: true })
    expect(confirm).toHaveBeenCalledWith({ title: '异步打开', msg: '确定要打开下拉菜单吗？' })
    resolveConfirm()
    await expect(opening).resolves.toBe(true)

    const closing = demo.handleBeforeToggle({ status: false })
    expect(confirm).toHaveBeenCalledWith({ title: '异步关闭', msg: '确定要关闭下拉菜单吗？' })
    rejectConfirm()
    await expect(closing).resolves.toBe(false)
  })

  it('正式示例初值与旧页一致', () => {
    const demo = createDropMenuDemo({ dialog: { confirm: vi.fn() as never } })
    expect(demo.value1.value).toBe(1)
    expect(demo.value2.value).toBe(0)
    expect(demo.value3.value).toBe(0)
    expect(demo.value4.value).toBe(0)
    expect(demo.value5.value).toBe(0)
    expect(demo.value6.value).toBe(0)
    expect(demo.value7.value).toBe(0)
    expect(demo.value8.value).toBe(0)
    expect(demo.value9.value).toBe(0)
    expect(demo.value10.value).toBe(0)
    expect(demo.valuetest.value).toBe(30)
    expect(demo.option1.value[1].tip).toBe(DROP_MENU_TIP)
    expect(demo.option2.value[0].label).toBe(DROP_MENU_COMPREHENSIVE)
  })
})
