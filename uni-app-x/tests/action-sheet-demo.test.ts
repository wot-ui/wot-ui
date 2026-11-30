import { expectedBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import ActionSheetPage from '../pages/action-sheet/index.uvue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { Action, Panel } from '../uni_modules/wot-ui-x/components/wd-action-sheet/types'
import { createAnimationClock } from './animation-clock'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdActionSheet,
    WdButton,
    WdConfigProvider,
    WdPortalHost,
    WdToast,
    'scroll-view': ScrollViewStub
  }
}

const theme = resolveTheme('light')
const app = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')
let animationClock: ReturnType<typeof createAnimationClock>

beforeEach(() => {
  vi.useFakeTimers()
  animationClock = createAnimationClock()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  // 页面宿主测量与窗口信息：portal 就绪，底部安全区 34px。
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowHeight: 812, safeAreaInsets: { bottom: 34 } }),
    createSelectorQuery() {
      let callback: ((rect: { width: number; height: number } | null) => void) | undefined
      const query = {
        in() {
          return query
        },
        select() {
          return query
        },
        boundingClientRect(next: typeof callback) {
          callback = next
          return query
        },
        exec() {
          callback?.({ width: 390, height: 800 })
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function advance(ms: number) {
  await animationClock.advance(ms)
  await flush()
}

async function settle() {
  await flush()
  await advance(0)
}

function mountPage() {
  const wrapper = mount(ActionSheetPage, { global: pageGlobal, attachTo: document.body })
  return wrapper
}

type Wrapper = ReturnType<typeof mountPage>

function groups(wrapper: Wrapper) {
  return wrapper.findAllComponents(DemoGroup)
}

function groupByTitle(wrapper: Wrapper, title: string) {
  const group = groups(wrapper).find((item) => item.props('title') === title)
  expect(group, `缺少分组：${title}`).toBeTruthy()
  return group!
}

function itemTitles(group: ReturnType<typeof groupByTitle>) {
  return group.findAllComponents(DemoGroupItem).map((item) => item.props('title'))
}

function buttons(group: ReturnType<typeof groupByTitle>) {
  return group.findAllComponents(WdButton)
}

function sheets(wrapper: Wrapper) {
  return wrapper.findAllComponents(WdActionSheet)
}

function sheet(wrapper: Wrapper, index: number) {
  return sheets(wrapper)[index]
}

function pageScroll(wrapper: Wrapper) {
  return wrapper.findComponent({ name: 'scroll-view' })
}

/** 六个原示例的「弹出菜单」按钮在「组件类型 / 组件状态 / 组件变体」中的顺序固定。 */
function openByButtonIndex(wrapper: Wrapper, index: number) {
  const button = wrapper.findAllComponents(WdButton)[index]
  expect(button, `缺少第 ${index} 个按钮`).toBeTruthy()
  return button.find('button').trigger('click')
}

async function clickByText(wrapper: Wrapper, text: string) {
  const found = wrapper.findAllComponents(WdButton).find((item) => item.props('text') === text)
  expect(found, `缺少按钮：${text}`).toBeTruthy()
  await found!.find('button').trigger('click')
  await settle()
}

function statusText(wrapper: Wrapper, prefix: string) {
  const found = wrapper.findAll('.page-action-sheet__status-text').find((item) => item.text().includes(prefix))
  expect(found, `缺少状态文本：${prefix}`).toBeTruthy()
  return found!
}

/** 只统计真正处于展示态（opacity 1）的 toast 文案。 */
function visibleMessages(wrapper: Wrapper) {
  return wrapper
    .findAll('.wd-toast-root')
    .filter((root) => {
      const transition = root.find('.wd-transition')
      return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
    })
    .map((root) => {
      const msg = root.find('.wd-toast__msg')
      return msg.exists() ? msg.text() : ''
    })
}

describe('ActionSheet Demo 与旧 uni-app/src/subPages/actionSheet/Index.vue 对照', () => {
  it('分组、条目与按钮逐项沿用旧页，六个示例初始关闭、标题示例取消文案为空', () => {
    const wrapper = mountPage()
    expect(groups(wrapper).map((group) => group.props('title'))).toEqual(['组件类型', '组件状态', '组件变体', 'uni-app x 扩展与验证'])
    expect(itemTitles(groupByTitle(wrapper, '组件类型'))).toEqual(['基本用法', '自定义面板单行', '自定义面板多行'])
    expect(itemTitles(groupByTitle(wrapper, '组件状态'))).toEqual(['选项状态'])
    expect(itemTitles(groupByTitle(wrapper, '组件变体'))).toEqual(['取消按钮', '标题'])
    expect(buttons(groupByTitle(wrapper, '组件类型')).map((item) => item.props('text'))).toEqual(['弹出菜单', '弹出菜单', '弹出菜单'])
    expect(buttons(groupByTitle(wrapper, '组件状态')).map((item) => item.props('text'))).toEqual(['弹出菜单'])
    expect(buttons(groupByTitle(wrapper, '组件变体')).map((item) => item.props('text'))).toEqual(['弹出菜单', '弹出菜单'])

    expect(sheets(wrapper)).toHaveLength(9)
    expect(sheets(wrapper).every((item) => item.props('modelValue') === false)).toBe(true)
    expect(sheet(wrapper, 5).props('title')).toBe('标题')
    expect(sheet(wrapper, 5).props('cancelText')).toBe('')
  })

  it('单行 6 项、双行 8+3 项、状态三项的数据与旧页一致', () => {
    const wrapper = mountPage()
    expect(sheet(wrapper, 1).props('panels') as Panel[]).toHaveLength(6)
    const multi = sheet(wrapper, 2).props('panels') as Panel[][]
    expect(multi).toHaveLength(2)
    expect(multi[0]).toHaveLength(8)
    expect(multi[1]).toHaveLength(3)
    expect(multi[0][0]).toEqual({ icon: 'user', title: '微信好友' })
    expect(multi[1][2]).toEqual({ icon: 'copy', title: '复制链接' })
    expect(sheet(wrapper, 1).props('cancelText')).toBe('取消')
    expect(sheet(wrapper, 2).props('cancelText')).toBe('取消')

    const status = sheet(wrapper, 3).props('actions') as Action[]
    expect(status).toEqual([
      { name: '颜色', color: theme['primary-6'] },
      { name: '禁用', disabled: true },
      { name: '', loading: true }
    ])
  })

  it('基本用法打开后点击动作项经 v-model 关闭，不额外弹 Toast', async () => {
    const wrapper = mountPage()
    await openByButtonIndex(wrapper, 0)
    await settle()
    expect(sheet(wrapper, 0).props('modelValue')).toBe(true)
    await sheet(wrapper, 0).findAll('.wd-action-sheet__action')[0].trigger('click')
    await settle()
    expect(sheet(wrapper, 0).props('modelValue')).toBe(false)
    expect(visibleMessages(wrapper)).toEqual([])
  })

  it('单行面板选择反馈 item.title 与 index，并关闭弹层', async () => {
    const wrapper = mountPage()
    await openByButtonIndex(wrapper, 1)
    await settle()
    await sheet(wrapper, 1).findAll('.wd-action-sheet__panel')[3].trigger('click')
    await settle()
    const toastStyle = () => (wrapper.get('.wd-toast-root .wd-transition').element as HTMLElement).style
    if (app) expect(toastStyle().opacity).toBe('0')
    await advance(150)
    if (app) {
      expect(Number(toastStyle().opacity)).toBeGreaterThan(0)
      expect(Number(toastStyle().opacity)).toBeLessThan(1)
    }
    await advance(149)
    if (app) {
      expect(Number(toastStyle().opacity)).toBeLessThan(1)
      expect(visibleMessages(wrapper)).toEqual([])
    }
    await advance(1)
    expect(visibleMessages(wrapper)).toEqual(['当前选中项: 收藏, 下标: 3'])
    expect(sheet(wrapper, 1).props('modelValue')).toBe(false)
  })

  it('双行面板反馈 rowIndex / colIndex，且不混用 index', async () => {
    const wrapper = mountPage()
    await openByButtonIndex(wrapper, 2)
    await settle()
    await sheet(wrapper, 2).findAll('.wd-action-sheet__panel')[10].trigger('click')
    await settle()
    await advance(300)
    expect(visibleMessages(wrapper)).toEqual(['当前选中项: 复制链接, 行下标: 1, 列下标: 2'])
    expect(sheet(wrapper, 2).props('modelValue')).toBe(false)
  })

  it('禁用与加载项不可选；遮罩仍可关闭状态示例', async () => {
    const wrapper = mountPage()
    await openByButtonIndex(wrapper, 3)
    await settle()
    const items = sheet(wrapper, 3).findAll('.wd-action-sheet__action')
    expect(items[1].classes()).toContain('wd-action-sheet__action--disabled')
    expect(items[2].classes()).toContain('wd-action-sheet__action--loading')
    await items[1].trigger('click')
    await items[2].trigger('click')
    await settle()
    expect(visibleMessages(wrapper)).toEqual([])
    expect(sheet(wrapper, 3).props('modelValue')).toBe(true)
    await sheet(wrapper, 3).get('.wd-overlay').trigger('click')
    await settle()
    expect(sheet(wrapper, 3).props('modelValue')).toBe(false)
  })

  it('取消按钮示例与标题默认插槽示例保留原行为；标题示例没有取消按钮', async () => {
    const wrapper = mountPage()
    await openByButtonIndex(wrapper, 4)
    await settle()
    expect(sheet(wrapper, 4).props('cancelText')).toBe('取消')
    await sheet(wrapper, 4).get('.wd-action-sheet__cancel').trigger('click')
    await settle()
    expect(sheet(wrapper, 4).props('modelValue')).toBe(false)

    await openByButtonIndex(wrapper, 5)
    await settle()
    expect(sheet(wrapper, 5).find('.wd-action-sheet__cancel').exists()).toBe(false)
    expect(sheet(wrapper, 5).find('.page-action-sheet__custom-content-text').text()).toBe('内容')
    await sheet(wrapper, 5).get('.wd-action-sheet__close .wd-icon').trigger('click')
    await settle()
    expect(sheet(wrapper, 5).props('modelValue')).toBe(false)
  })
})

describe('ActionSheet Demo 诊断验证', () => {
  it('事件顺序：select → update(false)，无 close；Toast 显示选项与下标', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '事件顺序')
    const diag = sheet(wrapper, 7)
    expect(diag.props('modelValue')).toBe(true)
    await diag.findAll('.wd-action-sheet__action')[0].trigger('click')
    await settle()
    await advance(300)
    expect(statusText(wrapper, '最近事件').text()).toContain('select(选项1, 下标 0) → update(false)')
    expect(statusText(wrapper, '次数：').text()).toContain('select 1')
    expect(statusText(wrapper, '次数：').text()).toContain('close 0')
    expect(visibleMessages(wrapper)).toEqual(['当前选中项: 选项1, 下标: 0'])
    expect(diag.props('modelValue')).toBe(false)
  })

  it('closeOnClickAction=false 只选择不关闭；遮罩关闭记录 click-modal → update → close', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '关闭动作后不关闭')
    const diag = sheet(wrapper, 7)
    await diag.findAll('.wd-action-sheet__action')[0].trigger('click')
    await settle()
    expect(diag.props('modelValue')).toBe(true)
    expect(statusText(wrapper, '最近事件').text()).toContain('select(选项1, 下标 0)')
    expect(statusText(wrapper, '最近事件').text()).not.toContain('update')
    await diag.get('.wd-overlay').trigger('click')
    await settle()
    expect(diag.props('modelValue')).toBe(false)
    const text = statusText(wrapper, '最近事件').text()
    expect(text).toContain('select(选项1, 下标 0)')
    expect(text.indexOf('click-modal')).toBeGreaterThan(-1)
    expect(text.indexOf('update(false)')).toBeGreaterThan(text.indexOf('click-modal'))
    expect(text.indexOf('close')).toBeGreaterThan(text.indexOf('update(false)'))
  })

  it('closeOnClickModal=false 时遮罩只派发 click-modal，不关闭也不更新', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '遮罩不关闭')
    const diag = sheet(wrapper, 7)
    await diag.get('.wd-overlay').trigger('click')
    await settle()
    expect(diag.props('modelValue')).toBe(true)
    expect(statusText(wrapper, '最近事件').text()).toContain('click-modal')
    expect(statusText(wrapper, '次数：').text()).toContain('update 0')
    expect(statusText(wrapper, '次数：').text()).toContain('close 0')
  })

  it('actions + panels 同时显示；面板选择反馈行/列下标', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '同时显示 action 与 panel')
    const diag = sheet(wrapper, 7)
    expect(diag.findAll('.wd-action-sheet__action')).toHaveLength(3)
    expect(diag.findAll('.wd-action-sheet__panel')).toHaveLength(11)
    await diag.findAll('.wd-action-sheet__panel')[2].trigger('click')
    await settle()
    await advance(300)
    expect(visibleMessages(wrapper)).toEqual(['当前选中项: QQ 好友, 行下标: 0, 列下标: 2'])
  })

  it('slot close 替换默认图标，点击先 update(false) 后 close', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '自定义关闭 slot')
    const diag = sheet(wrapper, 7)
    expect(diag.find('.page-action-sheet__slot-close').exists()).toBe(true)
    expect(diag.find('.wd-action-sheet__close .wd-icon').exists()).toBe(false)
    await diag.get('.page-action-sheet__slot-close').trigger('click')
    await settle()
    expect(diag.props('modelValue')).toBe(false)
    const text = statusText(wrapper, '最近事件').text()
    expect(text.indexOf('update(false)')).toBeGreaterThan(-1)
    expect(text.indexOf('close')).toBeGreaterThan(text.indexOf('update(false)'))
  })

  it('长 actions 与每行横滚 panels 使用真实 scroll-view', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '长 actions 列表')
    let diag = sheet(wrapper, 7)
    expect(diag.findAll('.wd-action-sheet__action')).toHaveLength(30)
    expect(diag.get('.wd-action-sheet__actions').attributes('data-direction')).toBe('vertical')
    await diag.get('.wd-overlay').trigger('click')
    await settle()

    await clickByText(wrapper, '每行横滚 panels')
    diag = sheet(wrapper, 7)
    expect(diag.findAll('.wd-action-sheet__panel')).toHaveLength(12)
    expect(diag.findAll('.wd-action-sheet__panels')).toHaveLength(1)
    expect(diag.get('.wd-action-sheet__panels').attributes('data-direction')).toBe('horizontal')
  })

  it('安全区开关只改变内容根节点的一次底部占位', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '安全区开')
    let diag = sheet(wrapper, 7)
    expect((diag.get('.wd-action-sheet').element as HTMLElement).style.paddingBottom).toBe('34px')
    await diag.get('.wd-overlay').trigger('click')
    await settle()

    await clickByText(wrapper, '安全区关')
    diag = sheet(wrapper, 7)
    expect((diag.get('.wd-action-sheet').element as HTMLElement).style.paddingBottom).toBe('0px')
  })

  it('duration=0 打开后选择立即关闭，无需等待 200ms', async () => {
    const wrapper = mountPage()
    await clickByText(wrapper, '时长 0 打开')
    const diag = sheet(wrapper, 7)
    expect(diag.props('duration')).toBe(0)
    await diag.findAll('.wd-action-sheet__action')[0].trigger('click')
    await flush()
    expect(diag.props('modelValue')).toBe(false)
  })

  it('rootPortal 示例使用局部主题并外移到页面宿主', async () => {
    const wrapper = mountPage()
    const portal = sheet(wrapper, 8)
    expect(portal.props('rootPortal')).toBe(true)
    const provider = wrapper.findAllComponents(WdConfigProvider).find((item) => item.props('themeVars'))
    expect(provider!.props('themeVars')).toMatchObject({ primary6: '#7C3AED', filledOppo: '#F5F0FF', radiusLarge: '16px' })

    await clickByText(wrapper, '外层主题打开')
    expect(portal.props('modelValue')).toBe(true)
    const content = document.querySelectorAll('.wd-action-sheet')
    const themed = Array.from(content).find(
      (item) => (item as HTMLElement).style.backgroundColor === expectedBackground('action-sheet-bg', '#F5F0FF')
    )
    expect(themed, '局部主题背景未生效').toBeTruthy()
  })

  it('弹层打开时卸载动作面板会减少列表并释放滚动锁，重新挂载后恢复', async () => {
    const wrapper = mountPage()
    expect(sheets(wrapper)).toHaveLength(9)
    await clickByText(wrapper, '打开动作面板')
    expect(sheet(wrapper, 6).props('modelValue')).toBe(true)
    expect(pageScroll(wrapper).props('direction')).toBe('none')

    await clickByText(wrapper, '卸载动作面板')
    await settle()
    expect(sheets(wrapper)).toHaveLength(8)
    expect(pageScroll(wrapper).props('direction')).toBe('vertical')

    await clickByText(wrapper, '重新挂载动作面板')
    expect(sheets(wrapper)).toHaveLength(9)
  })

  it('页面隐藏释放滚动锁，恢复后按仍显示的弹层重新加锁', async () => {
    const wrapper = mountPage()
    await openByButtonIndex(wrapper, 0)
    await settle()
    expect(pageScroll(wrapper).props('direction')).toBe('none')

    await clickByText(wrapper, '模拟页面隐藏')
    expect(pageScroll(wrapper).props('direction')).toBe('vertical')

    await clickByText(wrapper, '模拟页面恢复')
    expect(pageScroll(wrapper).props('direction')).toBe('none')

    await sheet(wrapper, 0).get('.wd-overlay').trigger('click')
    await advance(200)
    expect(pageScroll(wrapper).props('direction')).toBe('vertical')
  })
})
