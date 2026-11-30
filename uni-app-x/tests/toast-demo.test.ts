import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import ToastPage from '../pages/toast/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'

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
    WdButton,
    WdToast,
    WdConfigProvider,
    'scroll-view': ScrollViewStub
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage() {
  return mount(ToastPage, { global: pageGlobal })
}

function groups(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(DemoGroup)
}

function groupByTitle(wrapper: ReturnType<typeof mount>, title: string) {
  const group = groups(wrapper).find((item) => item.props('title') === title)
  expect(group, `缺少分组：${title}`).toBeTruthy()
  return group!
}

function itemTitles(group: ReturnType<typeof mount>) {
  return group.findAllComponents(DemoGroupItem).map((item) => item.props('title'))
}

function buttonTexts(group: ReturnType<typeof mount>) {
  return group.findAllComponents(WdButton).map((item) => item.props('text'))
}

function button(wrapper: ReturnType<typeof mount>, text: string) {
  const found = wrapper.findAllComponents(WdButton).find((item) => item.props('text') === text)
  expect(found, `缺少按钮：${text}`).toBeTruthy()
  return found!
}

async function clickButton(wrapper: ReturnType<typeof mount>, text: string) {
  await button(wrapper, text).find('button').trigger('click')
  await flush()
}

/** 只统计真正处于入场/展示态（opacity 1）的 toast 文案。 */
function visibleMessages(wrapper: ReturnType<typeof mount>) {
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

function visibleRoot(wrapper: ReturnType<typeof mount>) {
  const root = wrapper.findAll('.wd-toast-root').find((item) => {
    const transition = item.find('.wd-transition')
    return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
  })
  expect(root, '没有可见的 toast').toBeTruthy()
  return root!
}

function scrollDirection(wrapper: ReturnType<typeof mount>) {
  return wrapper.findComponent({ name: 'scroll-view' }).props('direction')
}

describe('Toast Demo 与旧 uni-app/src/subPages/toast/Index.vue 对照', () => {
  it('分组、条目与按钮文案逐项沿用旧页，自定义 fish 图标如实标注未迁移', () => {
    const wrapper = mountPage()
    expect(groups(wrapper).map((group) => group.props('title'))).toEqual(['组件类型', '组件状态', '组件样式', 'uni-app x 扩展与验证'])

    expect(itemTitles(groupByTitle(wrapper, '组件类型'))).toEqual(['基本用法', '类型toast'])
    expect(itemTitles(groupByTitle(wrapper, '组件状态'))).toEqual(['Loading', '纵向布局loading'])
    expect(itemTitles(groupByTitle(wrapper, '组件样式'))).toEqual(['使用图标', '提示位置', '排版方向'])

    expect(buttonTexts(groupByTitle(wrapper, '组件类型'))).toEqual(['toast', '长文案', '成功toast', '错误toast', '警告toast', '常规toast'])
    expect(buttonTexts(groupByTitle(wrapper, '组件状态'))).toEqual(['circular (默认)', 'spinner', 'dots', 'circular', 'spinner', 'dots'])
    expect(buttonTexts(groupByTitle(wrapper, '组件样式'))).toEqual(['内部图标', '顶部toast', '居中toast', '底部toast', '横向排版', '纵向排版'])

    const note = wrapper.find('.page-toast__note-text')
    expect(note.exists()).toBe(true)
    expect(note.text()).toContain('未迁移')
    expect(note.text()).toContain('classPrefix/cssIcon')
  })

  it('基本用法默认展示 2000ms', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, 'toast')
    expect(visibleMessages(wrapper)).toEqual(['提示信息'])
    vi.advanceTimersByTime(1999)
    await flush()
    expect(visibleMessages(wrapper)).toEqual(['提示信息'])
    vi.advanceTimersByTime(1)
    await flush()
    expect(visibleMessages(wrapper)).toEqual([])
  })

  it('成功 toast 使用内置 check-circle 图标并在 1500ms 关闭', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '成功toast')
    expect(visibleMessages(wrapper)).toEqual(['操作成功'])
    const icon = visibleRoot(wrapper).findComponent(WdIcon)
    expect(icon.props('name')).toBe('check-circle')
    vi.advanceTimersByTime(1499)
    await flush()
    expect(visibleMessages(wrapper)).toEqual(['操作成功'])
    vi.advanceTimersByTime(1)
    await flush()
    expect(visibleMessages(wrapper)).toEqual([])
  })

  it('loading 的 3s Demo 定时器可被新提示取消，不关闭后续 Toast', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, 'circular (默认)')
    expect(visibleMessages(wrapper)).toEqual(['3s后自动关闭'])
    vi.advanceTimersByTime(2500)
    await clickButton(wrapper, '成功toast')
    expect(visibleMessages(wrapper)).toEqual(['操作成功'])
    // 旧 loading timer 原定 3000ms 触发；此时成功 toast 仍应可见。
    vi.advanceTimersByTime(600)
    await flush()
    expect(visibleMessages(wrapper)).toEqual(['操作成功'])
    vi.advanceTimersByTime(900)
    await flush()
    expect(visibleMessages(wrapper)).toEqual([])
  })

  it('纵向 loading 保留旧诗文与竖排布局', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, 'circular')
    const root = visibleRoot(wrapper)
    expect(root.find('.wd-toast').classes()).toContain('is-vertical')
    expect(root.find('.wd-toast__msg').text()).toContain('芦叶满汀洲')
  })

  it('第二 selector 的 toast 与默认通道互不影响', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '显示第二个')
    expect(visibleMessages(wrapper)).toEqual(['第二个 selector'])
    await clickButton(wrapper, '关闭第二个')
    vi.advanceTimersByTime(300)
    await flush()
    expect(visibleMessages(wrapper)).toEqual([])
  })

  it('局部主题只作用于声明位置的 toast', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '显示局部主题')
    expect(visibleMessages(wrapper)).toEqual(['局部主题'])
    const msg = visibleRoot(wrapper).find('.wd-toast__msg')
    expect((msg.element as HTMLElement).style.color).toBe('rgb(255, 229, 138)')
  })

  it('cover 接入页面滚动锁，演示到期后自动释放', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '显示遮罩')
    expect(visibleMessages(wrapper)).toEqual(['遮罩期间背景不可点（2.5 秒后关闭）'])
    expect(wrapper.find('.wd-overlay').exists()).toBe(true)
    expect(visibleRoot(wrapper).attributes('style')).toContain('pointer-events')
    expect((visibleRoot(wrapper).element as HTMLElement).style.pointerEvents).toBe('auto')
    expect(scrollDirection(wrapper)).toBe('none')

    vi.advanceTimersByTime(2500)
    await flush()
    vi.advanceTimersByTime(300)
    await flush()
    expect(visibleMessages(wrapper)).toEqual([])
    expect(scrollDirection(wrapper)).toBe('vertical')
  })

  it('无文字 loading 的遮罩在 3 秒后自动关闭并恢复页面操作', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '无文字 loading')
    expect(visibleRoot(wrapper).find('.wd-toast__msg').exists()).toBe(false)
    expect(scrollDirection(wrapper)).toBe('none')
    vi.advanceTimersByTime(3000)
    await flush()
    vi.advanceTimersByTime(300)
    await flush()
    expect(visibleMessages(wrapper)).toEqual([])
    expect(scrollDirection(wrapper)).toBe('vertical')
    await clickButton(wrapper, 'toast')
    expect(visibleMessages(wrapper)).toEqual(['提示信息'])
  })

  it('页面 onHide 释放滚动锁，onShow 恢复仍有效的锁', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '显示遮罩')
    expect(scrollDirection(wrapper)).toBe('none')

    pageHooks.hide[pageHooks.hide.length - 1]()
    await flush()
    expect(scrollDirection(wrapper)).toBe('vertical')

    pageHooks.show[pageHooks.show.length - 1]()
    await flush()
    expect(scrollDirection(wrapper)).toBe('none')
  })

  it('消费者卸载重进后仍可显示新提示', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '卸载 wd-toast')
    expect(wrapper.findAll('.wd-toast-root')).toHaveLength(2)
    await clickButton(wrapper, '重新挂载 wd-toast')
    expect(wrapper.findAll('.wd-toast-root')).toHaveLength(3)
    await clickButton(wrapper, '显示常驻提示')
    expect(visibleMessages(wrapper)).toEqual(['常驻提示'])
  })

  it('opened/closed 次数按真实动画阶段累计', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '触发回调')
    expect(wrapper.find('.page-toast__status-text').text()).toContain('opened：0 次')
    vi.advanceTimersByTime(300)
    await flush()
    expect(wrapper.find('.page-toast__status-text').text()).toContain('opened：1 次')
    vi.advanceTimersByTime(1000)
    await flush()
    vi.advanceTimersByTime(300)
    await flush()
    expect(wrapper.find('.page-toast__status-text').text()).toContain('closed：1 次')
  })

  it('页面卸载清理 Demo 3s 定时器', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, 'circular (默认)')
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
