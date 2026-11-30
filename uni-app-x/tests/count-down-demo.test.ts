import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import CountDownPage from '../pages/count-down/index.uvue'
import WdCountDown from '../uni_modules/wot-ui-x/components/wd-count-down/wd-count-down.vue'
import WdGridItem from '../uni_modules/wot-ui-x/components/wd-grid-item/wd-grid-item.vue'

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

const THIRTY_HOURS = 30 * 60 * 60 * 1000

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame']
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

function mountPage() {
  return mount(CountDownPage, { global: pageGlobal })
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

describe('CountDown 正式 Demo（jsdom 只验证结构与交互逻辑，不代表原生渲染）', () => {
  it('保留旧版四组五项、顺序、文案与初值', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['组件类型', '组件变体', '组件样式', '特殊样式'])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '基本用法',
      '自定义格式',
      '毫秒级渲染',
      '自定义样式',
      '手动控制'
    ])

    const counters = wrapper.findAllComponents(WdCountDown)
    expect(counters).toHaveLength(5)
    // 旧页 time 初值 30 小时；手动控制固定 3000ms、毫秒级、不自动开始。
    expect(counters.map((counter) => counter.props('time'))).toEqual([THIRTY_HOURS, THIRTY_HOURS, THIRTY_HOURS, THIRTY_HOURS, 3000])
    expect(counters[1].props('format')).toBe('DD 天 HH 时 mm 分 ss 秒')
    expect(counters[2].props()).toMatchObject({ millisecond: true, format: 'HH:mm:ss:SS' })
    expect(counters[4].props()).toMatchObject({ millisecond: true, autoStart: false, format: 'ss:SSS' })
  })

  it('自定义样式插槽按 { current } 渲染时分秒，初值 30 小时拆为 6 时 0 分 0 秒', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.page-count-down__unit-text').map((node) => node.text())).toEqual(['6', '0', '0'])
    expect(wrapper.findAll('.page-count-down__colon')).toHaveLength(2)
  })

  it('手动控制按钮接入真实实例方法：开始后跑完触发“倒计时结束”Toast', async () => {
    const wrapper = mountPage()
    const gridItems = wrapper.findAllComponents(WdGridItem)
    expect(gridItems.map((item) => item.props('text'))).toEqual(['开始', '暂停', '重置'])

    const manual = wrapper.findAllComponents(WdCountDown)[4]
    expect(manual.text()).toBe('03:000')

    await gridItems[0].trigger('click')
    await flush()
    expect(toastShown(wrapper)).toBe(false)

    // 计时内核按 33ms 步进，3000ms 整点后的一拍才判定为 0。
    await vi.advanceTimersByTimeAsync(3100)
    await flush()
    expect(toastText(wrapper)).toBe('倒计时结束')
    // Toast 的原生入场动画持续 300ms，等待动画和末帧提交后检查终态。
    await vi.advanceTimersByTimeAsync(350)
    await flush()
    expect(toastShown(wrapper)).toBe(true)

    // 旧页使用 useToast 默认 2000ms，到点自动关闭。
    await vi.advanceTimersByTimeAsync(2000)
    await flush()
    expect(toastShown(wrapper)).toBe(false)
  })

  it('暂停保留剩余时间、不触发完成反馈；重置回到 3000ms 初值', async () => {
    const wrapper = mountPage()
    const gridItems = wrapper.findAllComponents(WdGridItem)

    await gridItems[0].trigger('click')
    await vi.advanceTimersByTimeAsync(1000)
    await gridItems[1].trigger('click')
    await flush()

    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(toastShown(wrapper)).toBe(false)
    expect(toastText(wrapper)).toBe('')

    await gridItems[2].trigger('click')
    await flush()
    expect(wrapper.findAllComponents(WdCountDown)[4].text()).toBe('03:000')
    expect(toastShown(wrapper)).toBe(false)
  })
})
