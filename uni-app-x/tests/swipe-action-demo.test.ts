import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SwipeActionPage from '../pages/swipe-action/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdSwipeAction from '../uni_modules/wot-ui-x/components/wd-swipe-action/wd-swipe-action.vue'

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

/** 页面接入 onShow/onHide/onUnload 释放滚动锁；jsdom 里只需提供可调用的页面钩子。 */
vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => {},
  onHide: () => {},
  onUnload: () => {}
}))

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

function mountPage() {
  return mount(SwipeActionPage, { global: pageGlobal })
}

async function flush(rounds = 10) {
  for (let index = 0; index < rounds; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function toastShown(wrapper: ReturnType<typeof mount>) {
  const transition = wrapper.find('.wd-transition')
  return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
}

function toastText(wrapper: ReturnType<typeof mount>) {
  const msg = wrapper.find('.wd-toast__msg')
  return msg.exists() ? msg.text() : ''
}

describe('SwipeAction 正式 Demo（jsdom 只验证结构与交互逻辑，不代表原生渲染与手势）', () => {
  it('保留旧版三组六项顺序，内容区恢复为真实 wd-cell', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['组件类型', '组件状态', '特殊样式', 'uni-app x 扩展与验证'])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '基本用法',
      '左右滑动',
      '禁用滑动按钮',
      '切换按钮',
      '关闭前拦截',
      '点击事件',
      '纵向长页中横滑',
      '两个实例交替展开',
      '异步关闭拒绝/允许',
      '禁用切换',
      '条件卸载重挂载'
    ])

    const cells = wrapper.findAllComponents(WdCell).map((cell) => [cell.props('title'), cell.props('value')])
    expect(cells.slice(0, 6)).toEqual([
      ['标题文字', '内容'],
      ['标题文字', '内容'],
      ['标题文字', '内容'],
      ['标题文字', '内容'],
      ['标题文字', '阻止点击内容区关闭'],
      ['标题文字', '内容']
    ])
    // 旧的 44px Cell 行高与左右满宽由正式组件承担，页面不再手写单元格。
    expect(wrapper.findAll('.page-swipe-action__cell').length).toBe(0)
  })

  it('实例数量、禁用与 beforeClose 接线保持：12 个真实 wd-swipe-action，未用按钮模拟滑动', () => {
    const wrapper = mountPage()
    const actions = wrapper.findAllComponents(WdSwipeAction)
    expect(actions).toHaveLength(12)
    // 只有“禁用滑动按钮”静态禁用；验证项里的禁用切换由页面状态控制，初始可用。
    expect(actions[2].props('disabled')).toBe(true)
    expect(actions.filter((action) => action.props('disabled') === true)).toHaveLength(1)
    expect(typeof actions[4].props('beforeClose')).toBe('function')
    // 切换按钮示例仍由页面 v-model 驱动左侧/右侧/关闭。
    expect(actions[3].props('modelValue')).toBe('close')
    expect(wrapper.find('.page-swipe-action__button-group').exists()).toBe(true)
    // 正式示例的操作区仍是滑动槽内容，不是 wd-button。
    expect(actions[0].find('.wd-swipe-action__right').findAllComponents(WdButton)).toHaveLength(0)
  })

  it('点击右侧操作项弹 Toast“点击了操作1/操作2/操作3”', async () => {
    const wrapper = mountPage()
    const basic = wrapper.findAllComponents(WdSwipeAction)[0]
    const buttons = basic.findAll('.page-swipe-action__button')
    expect(buttons.map((button) => button.text())).toEqual(['操作1', '操作2', '操作3'])

    await buttons[0].trigger('click')
    await flush()
    expect(toastText(wrapper)).toBe('点击了操作1')
    expect(toastShown(wrapper)).toBe(true)

    await buttons[1].trigger('click')
    await flush()
    expect(toastText(wrapper)).toBe('点击了操作2')
    expect(toastShown(wrapper)).toBe(true)
  })

  it('beforeClose：点击内容区拒绝关闭并提示，允许时先 loading 再给原因与位置', async () => {
    const wrapper = mountPage()
    const hook = wrapper.findAllComponents(WdSwipeAction)[4].props('beforeClose')!

    // 点击内容区：立即拒绝，返回 false。
    await expect(hook('click', 'inside')).resolves.toBe(false)
    await flush()
    expect(toastText(wrapper)).toBe('已拦截点击内容区导致的关闭')

    // 点击右侧操作区：先 loading“处理中...”，3s 后关闭并提示原因。
    const allowed = hook('click', 'right')
    await flush()
    expect(toastText(wrapper)).toBe('处理中...')
    expect(toastShown(wrapper)).toBe(true)

    await vi.advanceTimersByTimeAsync(3000)
    await flush()
    await expect(allowed).resolves.toBe(true)
    expect(toastText(wrapper)).toBe('click right导致滑动按钮关闭')
    expect(toastShown(wrapper)).toBe(true)

    // swipe 原因的中文句式与旧页另一条文案一致。
    const swiped = hook('swipe', 'right')
    await vi.advanceTimersByTimeAsync(3000)
    await flush()
    await expect(swiped).resolves.toBe(true)
    expect(toastText(wrapper)).toBe('swipe导致right滑动按钮关闭')
  })

  it('并发 beforeClose 各自计时 3000ms 结算，不互相取消（与旧页一致）', async () => {
    const wrapper = mountPage()
    const hook = wrapper.findAllComponents(WdSwipeAction)[4].props('beforeClose')!

    const first = hook('click', 'right')
    await vi.advanceTimersByTimeAsync(1000)
    const second = hook('click', 'left')
    await vi.advanceTimersByTimeAsync(2000)
    await expect(first).resolves.toBe(true)
    await flush()
    expect(toastText(wrapper)).toBe('click right导致滑动按钮关闭')

    await vi.advanceTimersByTimeAsync(1000)
    await expect(second).resolves.toBe(true)
    await flush()
    expect(toastText(wrapper)).toBe('click left导致滑动按钮关闭')
  })

  it('点击事件用真实 payload 生成“点击{value}关闭操作按钮”Toast', async () => {
    const wrapper = mountPage()
    const clickable = wrapper.findAllComponents(WdSwipeAction)[5]
    clickable.vm.$emit('click', { value: 'right' })
    await flush()
    expect(toastText(wrapper)).toBe('点击right关闭操作按钮')
    expect(toastShown(wrapper)).toBe(true)
  })

  it('卸载时清理未完成的 3s beforeClose 计时器并关闭 Toast', async () => {
    const wrapper = mountPage()
    const hook = wrapper.findAllComponents(WdSwipeAction)[4].props('beforeClose')!
    void hook('click', 'right')
    await flush()
    expect(toastShown(wrapper)).toBe(true)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
