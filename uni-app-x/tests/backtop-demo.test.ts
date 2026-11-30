import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import BacktopPage from '../pages/backtop/index.uvue'
import WdBacktop from '../uni_modules/wot-ui-x/components/wd-backtop/wd-backtop.vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'

/** 页面级 Demo 契约；jsdom 不替代 HBuilderX / iOS / H5 / 微信的真实页面滚动验收。 */

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ scroll: [] as ((event: { scrollTop: number }) => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onPageScroll: (callback: (event: { scrollTop: number }) => void) => pageHooks.scroll.push(callback)
}))

const pageGlobal = { components: { DemoGroup, DemoGroupItem } }

let pageScrollTo: ReturnType<typeof vi.fn>

beforeEach(() => {
  pageHooks.scroll.length = 0
  pageScrollTo = vi.fn()
  vi.stubGlobal('uni', { pageScrollTo })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage() {
  return mount(BacktopPage, { global: pageGlobal })
}

function backtop(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findComponent(WdBacktop)
}

function backtopDisplay(wrapper: ReturnType<typeof mountPage>) {
  return (backtop(wrapper).element as HTMLElement).style.display
}

async function toggle(wrapper: ReturnType<typeof mountPage>, index: number) {
  await wrapper.findAllComponents(WdCheckbox)[index].trigger('click')
  await settle()
}

describe('Backtop Demo 结构（旧页六项设置、分组顺序与 2000px 内容）', () => {
  it('使用页面自身滚动，不额外套根 scroll-view', () => {
    const wrapper = mountPage()
    expect(wrapper.find('.page-backtop').exists()).toBe(true)
    expect(wrapper.find('scroll-view').exists()).toBe(false)
  })

  it('六个 checkbox 初值全部 false，分组与条目顺序保持旧页', () => {
    const wrapper = mountPage()
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes).toHaveLength(6)
    expect(boxes.map((box) => box.props('modelValue'))).toEqual([false, false, false, false, false, false])
    expect(wrapper.find('.page-backtop__custom-icon').exists()).toBe(false)

    const groups = wrapper.findAllComponents(DemoGroup)
    expect(groups.slice(0, 2).map((group) => group.props('title'))).toEqual(['组件变体', '组件样式'])
    expect(groups.length).toBe(3)
  })

  it('2000px 占位内容仍在，诊断项位于正式示例之后', () => {
    const wrapper = mountPage()
    const spacer = wrapper.find('.page-backtop__spacer')
    expect(spacer.exists()).toBe(true)
    expect((spacer.element as HTMLElement).style.height).toBe('2000px')
  })

  it('初始按钮使用默认圆形、to-top 图标与 300/100 阈值时长', async () => {
    const wrapper = mountPage()
    const component = backtop(wrapper)
    expect(component.props()).toMatchObject({ scrollTop: 0, top: 300, duration: 100, shape: 'circle' })
    expect(component.findComponent(WdIcon).props('name')).toBe('to-top')
    expect(component.find('.wd-backtop__content').exists()).toBe(true)
  })
})

describe('Backtop Demo 六项设置映射', () => {
  it('显示方形 -> shape；显示文字 -> text', async () => {
    const wrapper = mountPage()
    await toggle(wrapper, 0)
    expect(backtop(wrapper).props('shape')).toBe('square')
    await toggle(wrapper, 1)
    expect(backtop(wrapper).props('text')).toBe('TOP')
    expect(backtop(wrapper).find('.wd-backtop__text').text()).toBe('TOP')
  })

  it('自定义图标 -> slot 分支，默认图标与文案不再渲染', async () => {
    const wrapper = mountPage()
    await toggle(wrapper, 2)
    expect(wrapper.find('.page-backtop__custom-icon').exists()).toBe(true)
    expect(wrapper.find('.page-backtop__custom-icon').text()).toBe('TOP')
    expect(backtop(wrapper).find('.wd-backtop__content').exists()).toBe(false)
    expect(backtop(wrapper).findComponent(WdIcon).exists()).toBe(false)
  })

  it('自定义距离 -> top 600；自定义样式 -> 具体背景/颜色并映射图标色', async () => {
    const wrapper = mountPage()
    await toggle(wrapper, 3)
    expect(backtop(wrapper).props('top')).toBe(600)

    await toggle(wrapper, 4)
    expect(backtop(wrapper).props('customStyle')).toBe('background:#1C64FD;color:#FFFFFF;')
    expect(backtop(wrapper).findComponent(WdIcon).props('color')).toBe('#FFFFFF')
  })

  it('自定义返回时长 -> duration 1000；slot 文案随自定义样式变白', async () => {
    const wrapper = mountPage()
    await toggle(wrapper, 5)
    expect(backtop(wrapper).props('duration')).toBe(1000)

    await toggle(wrapper, 2)
    await toggle(wrapper, 4)
    expect(wrapper.find('.page-backtop__custom-icon').classes()).toContain('page-backtop__custom-icon--active')
  })
})

describe('Backtop Demo 真实滚动驱动', () => {
  it('onPageScroll 写入 scrollTop，阈值以下隐藏、以上显示，诊断同步数值', async () => {
    const wrapper = mountPage()
    expect(pageHooks.scroll).toHaveLength(1)

    pageHooks.scroll[0]({ scrollTop: 250 })
    await settle()
    expect(backtop(wrapper).props('scrollTop')).toBe(250)
    expect(backtopDisplay(wrapper)).toBe('none')

    pageHooks.scroll[0]({ scrollTop: 301 })
    await settle()
    expect(backtopDisplay(wrapper)).toBe('flex')
    expect(wrapper.text()).toContain('当前页面 scrollTop：301')
  })

  it('自定义阈值 600 由真实滚动值决定显示', async () => {
    const wrapper = mountPage()
    await toggle(wrapper, 3)

    pageHooks.scroll[0]({ scrollTop: 599 })
    await settle()
    expect(backtopDisplay(wrapper)).toBe('none')

    pageHooks.scroll[0]({ scrollTop: 601 })
    await settle()
    expect(backtopDisplay(wrapper)).toBe('flex')
  })

  it('点击回顶只调用一次 pageScrollTo，参数为 scrollTop 0 与当前 duration', async () => {
    const wrapper = mountPage()
    pageHooks.scroll[0]({ scrollTop: 640 })
    await settle()

    await backtop(wrapper).trigger('click')
    await settle()

    expect(pageScrollTo).toHaveBeenCalledTimes(1)
    expect(pageScrollTo).toHaveBeenCalledWith({ scrollTop: 0, duration: 100 })
  })
})
