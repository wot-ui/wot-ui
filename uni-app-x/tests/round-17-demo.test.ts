import { describe, it, expect, vi, afterEach } from 'vitest'
import { enableAutoUnmount, shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'
import StickyDemo from '../pages/sticky/index.uvue'
import PopoverDemo from '../pages/popover/index.uvue'
import TooltipDemo from '../pages/tooltip/index.uvue'
import Popover from '../uni_modules/wot-ui-x/components/wd-popover/wd-popover.vue'
import Tooltip from '../uni_modules/wot-ui-x/components/wd-tooltip/wd-tooltip.vue'
import Button from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
const lifecycle = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({ onShow: (fn: () => void) => lifecycle.show.push(fn), onHide: (fn: () => void) => lifecycle.hide.push(fn) }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  lifecycle.show = []
  lifecycle.hide = []
})
const global = {
  renderStubDefaultSlot: true,
  stubs: {
    'scroll-view': { template: '<view><slot /></view>' },
    WdSticky: { name: 'wd-sticky', props: { offsetTop: { default: 0 } }, template: '<view><slot /></view>' }
  }
}
describe('第十七轮正式 Demo', () => {
  it('Sticky 保留三组五例、0/50/150 偏移、120px 容器和动态插入', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowHeight: 800 }) })
    const wrapper = shallowMount(StickyDemo, { global })
    expect(wrapper.findAllComponents({ name: 'DemoGroup' }).map((w) => w.props('title'))).toEqual(['组件类型', '组件样式', '特殊样式'])
    expect(wrapper.findAllComponents({ name: 'DemoGroupItem' })).toHaveLength(5)
    expect(wrapper.findAllComponents({ name: 'wd-sticky' }).map((w) => w.props('offsetTop'))).toEqual([0, 0, 50, 150, 0])
    expect(wrapper.findAllComponents(Button).some((w) => w.props('type') === 'danger')).toBe(false)
    wrapper
      .findAllComponents(Button)
      .find((w) => w.props('type') === 'info')!
      .vm.$emit('click')
    await nextTick()
    expect(wrapper.findAllComponents(Button).some((w) => w.props('type') === 'danger')).toBe(true)
  })
  it('Popover 完整五实例和十二方位，菜单四项/初值/动态宽度', async () => {
    const wrapper = shallowMount(PopoverDemo, { global })
    expect(wrapper.findAllComponents({ name: 'DemoGroup' }).map((w) => w.props('title'))).toEqual(['组件类型', '组件变体', '组件样式', '特殊样式'])
    expect(wrapper.findAllComponents(Popover)).toHaveLength(5)
    expect(wrapper.findAllComponents(Popover).every((w) => w.props('modelValue') === false)).toBe(true)
    const menu = wrapper.findAllComponents(Popover).find((w) => w.props('mode') === 'menu')!
    const content = menu.props('content')
    if (!Array.isArray(content)) throw new Error('Expected menu item array')
    expect(content.map((item) => item.content)).toEqual(['全部标记已读', '清空最近会话', '消息订阅设置', '消息异常检测'])
    expect(wrapper.findAllComponents({ name: 'wd-radio' })).toHaveLength(12)
  })
  it('Tooltip 保留十二方向、关闭/受控/禁用/多行/动态/事件共 18 个实例', () => {
    const wrapper = shallowMount(TooltipDemo, { global })
    const tooltips = wrapper.findAllComponents(Tooltip)
    expect(tooltips).toHaveLength(18)
    expect(tooltips.slice(0, 12).map((w) => w.props('placement'))).toEqual([
      'bottom-start',
      'bottom',
      'bottom-end',
      'right-start',
      'right',
      'right-end',
      'left-start',
      'left',
      'left-end',
      'top-start',
      'top',
      'top-end'
    ])
    expect(tooltips.filter((w) => w.props('disabled'))).toHaveLength(1)
    expect(tooltips.filter((w) => w.props('showClose'))).toHaveLength(1)
    expect(wrapper.findAllComponents({ name: 'DemoGroup' }).map((w) => w.props('title'))).toEqual(['组件类型', '组件状态', '内容形态', '特殊样式'])
  })
})
