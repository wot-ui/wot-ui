import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import CollapsePage from '../pages/collapse/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCollapse from '../uni_modules/wot-ui-x/components/wd-collapse/wd-collapse.vue'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import { createAnimationClock } from './animation-clock'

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

let navigateTo: ReturnType<typeof vi.fn>
let animationClock: ReturnType<typeof createAnimationClock>
const app = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')

beforeEach(() => {
  vi.useFakeTimers()
  animationClock = createAnimationClock()
  navigateTo = vi.fn()
  vi.stubGlobal('uni', { navigateTo })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

function mountPage() {
  return mount(CollapsePage, { global: pageGlobal })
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

describe('Collapse 正式 Demo（jsdom 只验证结构与交互逻辑，不代表原生渲染）', () => {
  it('保留旧版五个分组、条目顺序与文案，迁移验收分组在正式示例之后', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual([
      '组件类型',
      '组件状态',
      '组件变体',
      '组件样式',
      '特殊样式',
      'uni-app x 扩展与验证'
    ])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '手动切换',
      '基本用法',
      '禁用',
      '非受控模式',
      '手风琴',
      '查看更多',
      '自定义title',
      '查看更多-行数显示设置',
      '查看更多-具名插槽',
      '嵌套',
      '独立验收页入口'
    ])

    expect(
      wrapper
        .findAllComponents(WdButton)
        .slice(0, 5)
        .map((button) => button.text())
    ).toEqual(['全部切换', '全部展开', '全部收起', '全部切换跳过禁用', '全部选中跳过禁用'])
  })

  it('各示例绑定值与旧页初值一致，嵌套根值仍为不匹配的 "0"', () => {
    const wrapper = mountPage()
    const collapses = wrapper.findAllComponents(WdCollapse)
    expect(collapses.map((collapse) => collapse.props('modelValue')).slice(0, 8)).toEqual([
      ['item1'],
      ['item1'],
      undefined,
      'item1',
      false,
      ['item1'],
      false,
      false
    ])
    expect(collapses).toHaveLength(14)
    const nestedRoot = collapses[8]
    expect(nestedRoot.props('modelValue')).toEqual(['0'])
    // 嵌套示例：根面板 5 项，每项内部再挂一个 5 项子面板。
    expect(nestedRoot.findAllComponents(WdCollapse)).toHaveLength(5)
  })

  it('基础用法第三项展开前显示“加载中”loading Toast，500ms 后关闭并放行', async () => {
    const wrapper = mountPage()
    const headers = wrapper.findAll('.wd-collapse-item__header')
    const third = headers[2]
    expect(third.text()).toContain('标签3')
    expect(third.classes()).not.toContain('is-expanded')

    await third.trigger('click')
    await flush()
    expect(toastText(wrapper)).toBe('加载中')
    if (app) expect((wrapper.get('.wd-transition').element as HTMLElement).style.opacity).toBe('0')
    await animationClock.advance(300)
    expect(toastShown(wrapper)).toBe(true)
    expect(third.classes()).not.toContain('is-expanded')

    await animationClock.advance(199)
    await flush()
    expect(toastShown(wrapper)).toBe(true)
    expect(third.classes()).not.toContain('is-expanded')

    await animationClock.advance(1)
    await flush()
    expect(third.classes()).toContain('is-expanded')
    expect(wrapper.getComponent(WdTransition).props('show')).toBe(false)
    // 展开前回调同时把该项正文换成 Q1 长文案，与旧页一致。
    expect(wrapper.text()).toContain('Q1:七天无理由退换货制度')
    await animationClock.advance(300)
    expect(toastShown(wrapper)).toBe(false)
  })

  it('非拦截项点击不产生 Toast，禁用项点击不展开', async () => {
    const wrapper = mountPage()
    const headers = wrapper.findAll('.wd-collapse-item__header')

    // 首项初值为展开（value1=["item1"]）；第四项未展开且没有 beforeExpend。
    const plainHeader = headers[3]
    expect(plainHeader.text()).toContain('标签4')
    await plainHeader.trigger('click')
    await flush()
    expect(plainHeader.classes()).toContain('is-expanded')
    expect(toastShown(wrapper)).toBe(false)

    const disabledHeader = wrapper.findAll('.wd-collapse')[1].findAll('.wd-collapse-item__header')[1]
    expect(disabledHeader.text()).toContain('标签2')
    await disabledHeader.trigger('click')
    await flush()
    expect(disabledHeader.classes()).not.toContain('is-expanded')
    expect(toastShown(wrapper)).toBe(false)
  })
})
