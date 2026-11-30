import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { useToast } from '../uni_modules/wot-ui-x/components/wd-toast'
import type { Toast } from '../uni_modules/wot-ui-x/components/wd-toast/types'
import type { ToastPositionType } from '../uni_modules/wot-ui-x/components/wd-toast/types'

import { createAnimationClock } from './animation-clock'

enableAutoUnmount(afterEach)
const app = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')
let animationClock: ReturnType<typeof createAnimationClock>

beforeEach(() => {
  vi.useFakeTimers()
  animationClock = createAnimationClock()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountProvider(props: Record<string, unknown> = {}, selector = '') {
  const handles: { toast?: Toast } = {}
  const Provider = defineComponent({
    name: 'ToastComponentProvider',
    setup() {
      handles.toast = useToast(selector)
      return () => h('div', h(WdToast, { ...props, selector }))
    }
  })
  const wrapper = mount(Provider)
  return { wrapper, handles: handles as { toast: Toast } }
}

function styleOf(selector: string, wrapper: ReturnType<typeof mount>) {
  const element = wrapper.find(selector)
  return element.exists() ? (element.element as HTMLElement).style : null
}

function isShown(wrapper: ReturnType<typeof mount>) {
  const transition = wrapper.find('.wd-transition')
  return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
}

describe('WdToast 组件契约', () => {
  it('props 默认值与旧版一致', () => {
    const wrapper = mount(WdToast)
    expect(wrapper.classes()).toContain('wd-toast-root')
    expect(wrapper.props()).toMatchObject({
      selector: '',
      msg: '',
      direction: 'horizontal',
      iconName: '',
      loadingType: 'circular',
      loadingColor: '#ffffff',
      position: 'middle',
      zIndex: 100,
      cover: false,
      iconClass: ''
    })
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    expect(styleOf('.wd-toast-root', wrapper)?.pointerEvents).toBe('none')
  })

  it('结果图标映射到现有内置图标，默认白色 24px', async () => {
    const cases: Array<[string, string]> = [
      ['success', 'check-circle'],
      ['warning', 'exclamation-circle'],
      ['info', 'info-circle'],
      ['error', 'close-circle']
    ]
    for (const [iconName, expected] of cases) {
      const { wrapper, handles } = mountProvider()
      handles.toast.show({ iconName: iconName as 'success', duration: 0 })
      await flush()
      const icon = wrapper.findComponent({ name: 'wd-icon' })
      expect(icon.props('name')).toBe(expected)
      expect(icon.props('size')).toBe('24px')
      expect(icon.props('color')).toBe('#FFFFFFFF')
    }
  })

  it('iconName 优先于 iconClass，iconClass 可直接使用内置图标名', async () => {
    const first = mountProvider()
    first.handles.toast.show({ iconName: 'success', iconClass: 'star', duration: 0 })
    await flush()
    expect(first.wrapper.findComponent({ name: 'wd-icon' }).props('name')).toBe('check-circle')

    const second = mountProvider()
    second.handles.toast.show({ iconClass: 'star', duration: 0 })
    await flush()
    expect(second.wrapper.findComponent({ name: 'wd-icon' }).props('name')).toBe('star')
    expect(second.wrapper.find('.wd-toast').classes()).toContain('wd-toast--with-icon')
  })

  it('loading 优先于 iconName，无文案时使用 loading 内边距', async () => {
    const { wrapper, handles } = mountProvider()
    handles.toast.loading({ duration: 0 })
    await flush()
    expect(wrapper.findComponent({ name: 'wd-loading' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'wd-icon' }).exists()).toBe(false)
    expect(wrapper.find('.wd-toast').classes()).toContain('wd-toast--loading')
    // toast-loading-padding 映射到 $padding-main
    expect(styleOf('.wd-toast', wrapper)?.padding).toBe('10px')
    expect(wrapper.find('.wd-toast__msg').exists()).toBe(false)
  })

  it('loading 携带文案时按 with-icon 排版', async () => {
    const { wrapper, handles } = mountProvider()
    handles.toast.loading({ msg: '加载中', duration: 0, loadingType: 'spinner' })
    await flush()
    expect(wrapper.findComponent({ name: 'wd-loading' }).props('type')).toBe('spinner')
    expect(wrapper.find('.wd-toast').classes()).toContain('wd-toast--with-icon')
    expect(wrapper.find('.wd-toast__msg').text()).toBe('加载中')
    expect(styleOf('.wd-toast', wrapper)?.padding).toBe('16px')
    expect(styleOf('.wd-toast__msg', wrapper)?.marginLeft).toBe('8px')
  })

  it('四个位置沿用旧档位（50vh-40vh/50vh-18.8vh/居中/50vh+40vh），横竖排版切换 flex 方向', async () => {
    const positions: Array<[ToastPositionType, string]> = [
      ['top', '10%'],
      ['middle-top', '31.2%'],
      ['middle', '0px'],
      ['bottom', '90%']
    ]
    for (const [position, top] of positions) {
      const { wrapper, handles } = mountProvider()
      handles.toast.show({ msg: position, position, duration: 0 })
      await flush()
      expect(styleOf('.wd-transition', wrapper)?.top).toBe(top)
      expect(styleOf('.wd-toast', wrapper)?.transform).toBe('')
      expect(wrapper.find('.wd-toast').classes()).toContain(`wd-toast--${position}`)
    }

    const { wrapper, handles } = mountProvider()
    handles.toast.success({ msg: '竖排', direction: 'vertical', duration: 0 })
    await flush()
    expect(wrapper.find('.wd-toast').classes()).toContain('is-vertical')
    expect(styleOf('.wd-toast', wrapper)?.flexDirection).toBe('column')
    expect(styleOf('.wd-toast__msg', wrapper)?.marginLeft).toBe('0px')
  })

  it('遮罩与内容为同层直接兄弟，内容 z-index 更高，遮罩透明', async () => {
    const { wrapper, handles } = mountProvider({ cover: true })
    handles.toast.show({ msg: '遮罩', duration: 0 })
    await flush()
    const root = wrapper.find('.wd-toast-root').element
    const overlay = wrapper.find('.wd-overlay')
    const transition = wrapper.find('.wd-transition')
    expect(overlay.exists()).toBe(true)
    expect(overlay.element.parentElement).toBe(root)
    expect(transition.element.parentElement).toBe(root)
    expect(styleOf('.wd-overlay', wrapper)?.zIndex).toBe('0')
    expect(styleOf('.wd-overlay', wrapper)?.backgroundColor).toBe('transparent')
    expect(styleOf('.wd-transition', wrapper)?.zIndex).toBe('1')
    expect(styleOf('.wd-toast-root', wrapper)?.pointerEvents).toBe('auto')

    handles.toast.close()
    await flush()
    await animationClock.advance(300)
    await flush()
    expect(styleOf('.wd-toast-root', wrapper)?.pointerEvents).toBe('none')
  })

  it('cover=false 时不渲染透明全屏层，背景保持可点', async () => {
    const { wrapper, handles } = mountProvider({ cover: false })
    handles.toast.show({ msg: '无遮罩', duration: 0 })
    await flush()
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    expect(styleOf('.wd-toast-root', wrapper)?.pointerEvents).toBe('none')
  })

  it('opened 在 after-enter、closed 在 after-leave，各一次', async () => {
    const opened = vi.fn()
    const closed = vi.fn()
    const { wrapper, handles } = mountProvider()
    handles.toast.show({ msg: '回调', duration: 0, opened, closed })
    await flush()
    if (app) expect(styleOf('.wd-transition', wrapper)?.opacity).toBe('0')
    await animationClock.advance(299)
    expect(opened).not.toHaveBeenCalled()
    if (app) expect(Number(styleOf('.wd-transition', wrapper)?.opacity)).toBeLessThan(1)
    await animationClock.advance(1)
    expect(isShown(wrapper)).toBe(true)
    expect(opened).toHaveBeenCalledTimes(1)
    await animationClock.advance(5000)
    expect(opened).toHaveBeenCalledTimes(1)

    handles.toast.close()
    await flush()
    // 离场期间保留旧视觉配置。
    expect(wrapper.find('.wd-toast__msg').text()).toBe('回调')
    expect(closed).not.toHaveBeenCalled()
    await animationClock.advance(299)
    expect(closed).not.toHaveBeenCalled()
    if (app) expect(Number(styleOf('.wd-transition', wrapper)?.opacity)).toBeGreaterThan(0)
    await animationClock.advance(1)
    expect(closed).toHaveBeenCalledTimes(1)
    expect(isShown(wrapper)).toBe(false)
  })

  it('快速关闭后重开时，旧请求的 closed 不落到新请求', async () => {
    const closedA = vi.fn()
    const closedB = vi.fn()
    const { wrapper, handles } = mountProvider()
    handles.toast.show({ msg: 'A', duration: 0, closed: closedA })
    await flush()
    await animationClock.advance(300)
    expect(closedA).not.toHaveBeenCalled()

    handles.toast.close()
    await flush()
    await animationClock.advance(100)
    handles.toast.show({ msg: 'B', duration: 0, closed: closedB })
    await flush()
    await animationClock.advance(1000)
    await flush()
    expect(closedA).not.toHaveBeenCalled()
    expect(isShown(wrapper)).toBe(true)
    expect(wrapper.find('.wd-toast__msg').text()).toBe('B')

    handles.toast.close()
    await flush()
    await animationClock.advance(300)
    expect(closedA).not.toHaveBeenCalled()
    expect(closedB).toHaveBeenCalledTimes(1)
  })

  it('已显示时替换文案不再次 opened，closed 跟随最新请求', async () => {
    const openedA = vi.fn()
    const openedB = vi.fn()
    const closedB = vi.fn()
    const { wrapper, handles } = mountProvider()
    handles.toast.show({ msg: 'A', duration: 0, opened: openedA })
    await flush()
    await animationClock.advance(300)
    expect(openedA).toHaveBeenCalledTimes(1)

    handles.toast.show({ msg: 'B', duration: 0, opened: openedB, closed: closedB })
    await flush()
    await animationClock.advance(3000)
    expect(openedA).toHaveBeenCalledTimes(1)
    expect(openedB).not.toHaveBeenCalled()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('B')

    handles.toast.close()
    await flush()
    await animationClock.advance(300)
    expect(openedB).not.toHaveBeenCalled()
    expect(closedB).toHaveBeenCalledTimes(1)
  })

  it('卸载时不派发迟到的 opened/closed', async () => {
    const opened = vi.fn()
    const closed = vi.fn()
    const { wrapper, handles } = mountProvider()
    handles.toast.show({ msg: '卸载', duration: 500, opened, closed })
    await flush()
    wrapper.unmount()
    await animationClock.advance(5000)
    expect(opened).not.toHaveBeenCalled()
    expect(closed).not.toHaveBeenCalled()
  })

  it('同一通道被两个 wd-toast 消费时，opened/closed 只结算一次', async () => {
    const opened = vi.fn()
    const closed = vi.fn()
    const handles: { toast?: Toast } = {}
    const Provider = defineComponent({
      name: 'ToastDuplicateProvider',
      setup() {
        handles.toast = useToast()
        return () => h('div', [h(WdToast, { customClass: 'toast-dup-a' }), h(WdToast, { customClass: 'toast-dup-b' })])
      }
    })
    const wrapper = mount(Provider)
    handles.toast!.show({ msg: '重复消费者', duration: 0, opened, closed })
    await flush()
    expect(wrapper.find('.toast-dup-a .wd-toast__msg').text()).toBe('重复消费者')
    expect(wrapper.find('.toast-dup-b .wd-toast__msg').text()).toBe('重复消费者')
    await animationClock.advance(300)
    expect(opened).toHaveBeenCalledTimes(1)
    handles.toast!.close()
    await flush()
    await animationClock.advance(300)
    expect(closed).toHaveBeenCalledTimes(1)
  })

  it('option 未提供的字段回落到组件 props，并保留 props 回调', async () => {
    const opened = vi.fn()
    const closed = vi.fn()
    const { wrapper, handles } = mountProvider({
      msg: 'props 消息',
      iconName: 'success',
      direction: 'vertical',
      position: 'top',
      zIndex: 20,
      cover: true,
      opened,
      closed
    })
    handles.toast.show({ duration: 0 })
    await flush()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('props 消息')
    expect(wrapper.findComponent({ name: 'wd-icon' }).props('name')).toBe('check-circle')
    expect(wrapper.find('.wd-toast').classes()).toContain('is-vertical')
    expect(wrapper.find('.wd-toast').classes()).toContain('wd-toast--top')
    expect(styleOf('.wd-toast-root', wrapper)?.zIndex).toBe('20')
    expect(wrapper.find('.wd-overlay').exists()).toBe(true)
    await animationClock.advance(300)
    expect(opened).toHaveBeenCalledTimes(1)

    handles.toast.close()
    await flush()
    await animationClock.advance(300)
    expect(closed).toHaveBeenCalledTimes(1)
  })

  it('未匹配 selector 的组件保持隐藏', async () => {
    const { wrapper, handles } = mountProvider({}, 'main')
    const other = mountProvider({}, 'other')
    handles.toast.show({ msg: '只给 main' })
    await flush()
    await animationClock.advance(300)
    expect(isShown(wrapper)).toBe(true)
    expect(isShown(other.wrapper)).toBe(false)
  })

  it('文案与盒子使用已有令牌：白字、16px、行高 24px、8px 圆角、300px 上限', async () => {
    const { wrapper, handles } = mountProvider()
    handles.toast.show({ msg: '令牌', duration: 0 })
    await flush()
    const box = styleOf('.wd-toast', wrapper)
    expect(box?.maxWidth).toBe('300px')
    expect(box?.padding).toBe('16px')
    expect(box?.borderRadius).toBe('8px')
    expectThemeBackground(box?.backgroundColor ?? '', 'toast-bg', 'rgba(0, 0, 0, 0.75)')
    expect(box?.color).toBe('rgb(255, 255, 255)')
    expect(box?.fontSize).toBe('16px')
    const msg = styleOf('.wd-toast__msg', wrapper)
    expect(msg?.lineHeight).toBe('24px')
    expect(msg?.color).toBe('rgb(255, 255, 255)')
  })

  it('局部主题只影响声明位置的 toast', async () => {
    const handles: { toast?: Toast } = {}
    const Page = defineComponent({
      name: 'ToastThemePage',
      setup() {
        handles.toast = useToast()
        return () => h(WdConfigProvider, { themeVars: { textWhite: '#FF0000' } }, () => h(WdToast, { customClass: 'toast-themed' }))
      }
    })
    const wrapper = mount(Page)
    handles.toast!.show({ msg: '主题', duration: 0 })
    await flush()
    expect(styleOf('.toast-themed .wd-toast__msg', wrapper)?.color).toBe('rgb(255, 0, 0)')
  })
})
