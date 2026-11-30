import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdTour from '../uni_modules/wot-ui-x/components/wd-tour/wd-tour.vue'

/** 组件契约测试：使用公开 selector query 的 uni 适配替身，不证明 Vapor 原生渲染或真实设备定位。 */
enableAutoUnmount(afterEach)

/** 默认条件分支为 mp-weixin；App/H5 由 WOT_X_TEST_PLATFORM 切换预处理。 */
const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const isApp = ['app', 'app-harmony'].includes(platform)
const isAndroid = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

type RecordedEvent = { name: string; payload: unknown[] }

const steps = [
  { element: '#s1', content: '第一步内容' },
  { element: '#s2', content: '第二步内容' },
  { element: '#s3', content: '第三步内容' },
  { element: '#s4', content: '第四步内容' }
]

let rects: Record<string, Rect | null>
let popoverRect: Rect | null
let scrollTop: number | null
let holdQueries: boolean
let held: (() => void)[]
let pageScrollTo: ReturnType<typeof vi.fn<[options: { scrollTop?: number; duration?: number; success?: () => void }], void>>
let menuTop: number | null
let windowSize: { width: number; height: number }

function createQuery() {
  const queue: (() => void)[] = []
  const query: Record<string, unknown> = {
    in: () => query,
    select: (selector: string) => ({
      boundingClientRect: (callback?: (rect: unknown) => void) => {
        queue.push(() => callback?.(selector.startsWith('#wd-tour-popover-') ? popoverRect : rects[selector] ?? null))
        return query
      },
      scrollOffset: (callback: (offset: unknown) => void) => {
        queue.push(() => callback(scrollTop === null ? null : { scrollTop }))
        return query
      }
    }),
    selectViewport: () => ({
      boundingClientRect: (callback?: (rect: unknown) => void) => {
        queue.push(() => callback?.(null))
        return query
      },
      scrollOffset: (callback: (offset: unknown) => void) => {
        queue.push(() => callback(scrollTop === null ? null : { scrollTop }))
        return query
      }
    }),
    exec: () => {
      const run = () => queue.splice(0).forEach((callback) => callback())
      if (holdQueries) held.push(run)
      else run()
    }
  }
  return query
}

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery: createQuery,
    getWindowInfo: () => ({ windowWidth: windowSize.width, windowHeight: windowSize.height, statusBarHeight: 44 }),
    getMenuButtonBoundingClientRect: () => (menuTop === null ? null : { top: menuTop }),
    pageScrollTo
  })
}

function resetEnvironment() {
  rects = {
    '#s1': { top: 200, left: 100, width: 160, height: 80 },
    '#s2': { top: 400, left: 100, width: 160, height: 80 },
    '#s3': { top: 600, left: 100, width: 160, height: 80 },
    '#s4': { top: 700, left: 100, width: 160, height: 60 }
  }
  popoverRect = { top: 300, left: 68, width: 240, height: 100 }
  scrollTop = 0
  holdQueries = false
  held = []
  menuTop = 48
  windowSize = { width: 375, height: 800 }
  pageScrollTo = vi.fn()
  stubUni()
}

const RichTextView = defineComponent({
  name: 'RichTextView',
  props: { nodes: { type: [String, Array], default: '' } },
  template: '<div class="rich-text-stub">{{ nodes }}</div>'
})

function mountTour(props: Record<string, unknown> = {}, slots: Record<string, string | ((...args: any[]) => any)> = {}) {
  return mount(WdTour, {
    props: { steps, ...props },
    slots,
    global: { stubs: { 'rich-text': RichTextView } }
  })
}

function styleOf(wrapper: ReturnType<typeof mountTour>, selector: string): CSSStyleDeclaration {
  const element = wrapper.find(selector).element as HTMLElement
  return element.style
}

async function settle(times = 3) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await vi.advanceTimersByTimeAsync(20)
    await flushPromises()
  }
  await nextTick()
}

async function settleAll() {
  await nextTick()
  await vi.runAllTimersAsync()
  await flushPromises()
  await nextTick()
}

function highlight(wrapper: ReturnType<typeof mountTour>) {
  return wrapper.find('.wd-tour__highlight')
}

function highlightStyle(wrapper: ReturnType<typeof mountTour>) {
  return styleOf(wrapper, '.wd-tour__highlight')
}

async function clickNext(wrapper: ReturnType<typeof mountTour>) {
  await wrapper.find('.wd-tour__next .wd-button__native').trigger('click')
  await flushPromises()
}

/** emitted() 按事件名分组，不保留跨事件时序；用监听器记录真实顺序。 */
function mountWithRecorder(props: Record<string, unknown> = {}) {
  const calls: RecordedEvent[] = []
  const record =
    (name: string) =>
    (...payload: unknown[]) =>
      calls.push({ name, payload })
  const wrapper = mountTour({
    ...props,
    onNext: record('next'),
    onPrev: record('prev'),
    onChange: record('change'),
    onFinish: record('finish'),
    onSkip: record('skip'),
    onError: record('error'),
    'onUpdate:current': record('update:current'),
    'onUpdate:modelValue': record('update:modelValue')
  })
  return { wrapper, calls }
}

beforeEach(() => {
  resetEnvironment()
  vi.useFakeTimers()
  if (isAndroid) {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 16))
    vi.stubGlobal('cancelAnimationFrame', clearTimeout)
  }
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('WdTour 基础渲染与默认值', () => {
  it('modelValue 为 false 时不渲染引导层，也不发起查询', async () => {
    const wrapper = mountTour()
    await settle()
    expect(wrapper.find('.wd-tour').exists()).toBe(false)
    expect(pageScrollTo).not.toHaveBeenCalled()
  })

  it('打开后渲染四块真实遮罩、开孔与提示，按钮文案沿用旧版默认值', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()

    expect(wrapper.find('.wd-tour').exists()).toBe(true)
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(4)
    const frame = highlightStyle(wrapper)
    expect(frame.top).toBe('192px')
    expect(frame.left).toBe('92px')
    expect(frame.width).toBe('176px')
    expect(frame.height).toBe('96px')
    expect(frame.borderRadius).toBe('4px')
    expect(frame.transitionDuration).toBe(isAndroid ? '0ms' : '300ms')
    expect(frame.boxShadow).toBe('')
    expect(styleOf(wrapper, '.wd-tour__corner-mask').overflow).toBe('hidden')
    if (isApp) {
      expect(wrapper.findAll('.wd-tour__corner-ring')).toHaveLength(4)
      expect(styleOf(wrapper, '.wd-tour__corner-ring').borderWidth).toBe('4px')
      expect(wrapper.find('.wd-tour__corner-shadow').exists()).toBe(false)
    } else expect(styleOf(wrapper, '.wd-tour__corner-shadow').boxShadow).toBe('0 0 0 800px #0000008C')
    expect(wrapper.find('.rich-text-stub').text()).toBe('第一步内容')

    expect(wrapper.find('.wd-tour__prev').exists()).toBe(false)
    expect(wrapper.find('.wd-tour__skip').exists()).toBe(true)
    expect(wrapper.find('.wd-tour__next').exists()).toBe(true)
    expect(wrapper.find('.wd-tour__finish').exists()).toBe(false)
    expect(wrapper.find('.wd-tour__next').text()).toContain('下一步(1/4)')
    expect(wrapper.find('.wd-tour__skip').text()).toContain('跳过')
    expect(wrapper.emitted('update:current')).toEqual([[0]])
  })

  it('自定义四个按钮文案与 zIndex / customClass / customStyle', async () => {
    const wrapper = mountTour({
      modelValue: true,
      prevText: '返回',
      nextText: '继续',
      skipText: '忽略',
      finishText: '知道了',
      zIndex: 1200,
      customClass: 'tour-root',
      customStyle: 'opacity:0.5;'
    })
    await wrapper.setProps({ current: 1 })
    await settle()
    const root = wrapper.find('.wd-tour')
    expect(root.classes()).toContain('tour-root')
    expect((root.element as HTMLElement).style.zIndex).toBe('1200')
    expect((root.element as HTMLElement).style.opacity).toBe('0.5')
    expect(wrapper.find('.wd-tour__prev').text()).toContain('返回')
    expect(wrapper.find('.wd-tour__next').text()).toContain('继续(2/4)')
    expect(wrapper.find('.wd-tour__skip').text()).toContain('忽略')
  })

  it('showTourButtons 为 false 时不渲染按钮区域', async () => {
    const wrapper = mountTour({ modelValue: true, showTourButtons: false })
    await settle()
    expect(wrapper.find('.wd-tour__buttons').exists()).toBe(false)
  })
})

describe('WdTour 事件与公开方法（顺序与 payload 以旧源码为准）', () => {
  it('下一步：next → change → update:current，payload 含 prevCurrent/current/total/isElementInTop', async () => {
    const { wrapper, calls } = mountWithRecorder({ modelValue: true })
    await settle()
    calls.length = 0
    await clickNext(wrapper)
    await settle()
    expect(calls.map((event) => event.name)).toEqual(['next', 'change', 'update:current'])
    expect(calls[0].payload).toEqual([{ prevCurrent: 0, current: 1, total: 4, isElementInTop: true }])
    expect(calls[1].payload).toEqual([{ current: 1 }])
    expect(calls[2].payload).toEqual([1])
  })

  it('上一步：prev → change，上一步按钮只在索引大于 0 时渲染', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    await wrapper.setProps({ current: 2 })
    await settle()
    expect(wrapper.find('.wd-tour__prev').exists()).toBe(true)
    await wrapper.find('.wd-tour__prev .wd-button__native').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('prev')).toEqual([[{ prevCurrent: 2, current: 1, total: 4, isElementInTop: false }]])
    expect(wrapper.emitted('change')).toEqual([[{ current: 1 }]])
    expect(wrapper.find('.wd-tour__next').text()).toContain('下一步(2/4)')
  })

  it('最后一步显示完成按钮，finish 后重置索引并关闭', async () => {
    const { wrapper, calls } = mountWithRecorder({ modelValue: true })
    await settle()
    await wrapper.setProps({ current: 3 })
    await settle()
    expect(wrapper.find('.wd-tour__next').exists()).toBe(false)
    calls.length = 0
    await wrapper.find('.wd-tour__finish .wd-button__native').trigger('click')
    await flushPromises()
    await settle()
    expect(calls.map((event) => event.name)).toEqual(['finish', 'update:modelValue', 'update:current'])
    expect(calls[0].payload).toEqual([{ current: 3, total: 4 }])
    expect(calls[1].payload).toEqual([false])
    expect(calls[2].payload).toEqual([0])
  })

  it('skip 始终可用，skip 后重置索引并关闭', async () => {
    const { wrapper, calls } = mountWithRecorder({ modelValue: true })
    await settle()
    calls.length = 0
    await wrapper.find('.wd-tour__skip .wd-button__native').trigger('click')
    await flushPromises()
    await settle()
    // 索引本来就是 0，重置不触发 update:current；finish 同理只在索引变化时补发。
    expect(calls.map((event) => event.name)).toEqual(['skip', 'update:modelValue'])
    expect(calls[0].payload).toEqual([{ current: 0, total: 4 }])
    expect(calls[1].payload).toEqual([false])
  })

  it('公开 handlePrev / handleNext / handleFinish / handleSkip 与内部按钮一致', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    const vm = wrapper.vm as unknown as {
      handleNext: () => void
      handlePrev: () => void
      handleFinish: () => void
      handleSkip: () => void
    }
    vm.handleNext()
    await settle()
    expect(wrapper.emitted('next')?.[0]).toEqual([{ prevCurrent: 0, current: 1, total: 4, isElementInTop: true }])
    vm.handlePrev()
    await settle()
    expect(wrapper.emitted('prev')?.[0]).toEqual([{ prevCurrent: 1, current: 0, total: 4, isElementInTop: false }])
    vm.handleFinish()
    await settle()
    expect(wrapper.emitted('finish')?.[0]).toEqual([{ current: 0, total: 4 }])
    vm.handleSkip()
    await settle()
    expect(wrapper.emitted('skip')?.[0]).toEqual([{ current: 0, total: 4 }])
  })

  it('空步骤列表不进入无限 skip，next 直接 finish', async () => {
    const wrapper = mountTour({ modelValue: true, steps: [] })
    await settle()
    expect(wrapper.emitted('error')).toBeUndefined()
    expect(wrapper.find('.wd-tour__next').exists()).toBe(true)
    expect(wrapper.find('.wd-tour__next').text()).toContain('下一步(1/0)')
    await clickNext(wrapper)
    expect(wrapper.emitted('finish')).toEqual([[{ current: 0, total: 0 }]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('单步时只显示跳过与完成', async () => {
    const wrapper = mountTour({ modelValue: true, steps: [{ element: '#s1', content: '唯一一步' }] })
    await settle()
    expect(wrapper.find('.wd-tour__prev').exists()).toBe(false)
    expect(wrapper.find('.wd-tour__next').exists()).toBe(false)
    expect(wrapper.find('.wd-tour__finish').exists()).toBe(true)
    expect(wrapper.find('.wd-tour__skip').exists()).toBe(true)
  })

  it('越界 current 保持旧版行为：prev/next 可点但 next 直接 finish', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    await wrapper.setProps({ current: 9 })
    await settle()
    expect(wrapper.find('.wd-tour__prev').exists()).toBe(true)
    expect(wrapper.find('.wd-tour__next').exists()).toBe(true)
    expect(wrapper.find('.wd-tour__finish').exists()).toBe(false)
    await clickNext(wrapper)
    expect(wrapper.emitted('finish')).toEqual([[{ current: 9, total: 4 }]])
  })
})

describe('WdTour 受控 current、动态 steps 与竞态', () => {
  it('初次打开按传入 current 定位，不覆盖为第一步', async () => {
    const wrapper = mountTour({ modelValue: true, current: 2 })
    await settle()
    expect(wrapper.find('.wd-tour__next').text()).toContain('(3/4)')
    expect(wrapper.emitted('update:current')).toEqual([[2]])
    expect(wrapper.find('.rich-text-stub').text()).toBe(steps[2].content)
  })

  it('current 变化同步内部索引并重新测量', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    expect(highlightStyle(wrapper).top).toBe('192px')
    await wrapper.setProps({ current: 2 })
    await settleAll()
    expect(wrapper.emitted('update:current')).toEqual([[0], [2]])
    expect(highlightStyle(wrapper).top).toBe('592px')
  })

  it.runIf(isAndroid)('切换提示方位时，遮罩开孔、圆角和提示框经过中间位置', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settleAll()
    await wrapper.setProps({ current: 1 })
    await settle(7)

    const top = Number.parseFloat(highlightStyle(wrapper).top)
    expect(top).toBeGreaterThan(192)
    expect(top).toBeLessThan(392)
    expect(styleOf(wrapper, '.wd-tour__mask-block').height).toBe(highlightStyle(wrapper).top)
    expect(styleOf(wrapper, '.wd-tour__corner-mask').top).toBe(highlightStyle(wrapper).top)
    expect(styleOf(wrapper, '.wd-tour__popover-wrapper').bottom).toBe('428px')
    expect(styleOf(wrapper, '.wd-tour__popover-wrapper').transform).not.toBe('translate(0px,0px)')
    expect(styleOf(wrapper, '.wd-tour__popover').transform).toBe('')

    await settleAll()
    expect(highlightStyle(wrapper).top).toBe('392px')
    expect(styleOf(wrapper, '.wd-tour__popover-wrapper').transform).toBe('translate(0px,0px)')
  })

  it('step 覆盖 padding / offset / placement', async () => {
    const wrapper = mountTour({
      modelValue: true,
      steps: [{ element: '#s1', content: '覆盖', padding: 20, offset: 40, placement: 'top' }]
    })
    await settle()
    expect(highlightStyle(wrapper).top).toBe('180px')
    expect(highlightStyle(wrapper).width).toBe('200px')
    expect(styleOf(wrapper, '.wd-tour__popover-wrapper').bottom).toBe('660px')
  })

  it('steps 数组替换后重新测量，不额外发 update:current', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    rects['#s9'] = { top: 100, left: 20, width: 120, height: 40 }
    await wrapper.setProps({ steps: [{ element: '#s9', content: '新的第一步' }] })
    await settleAll()
    expect(highlightStyle(wrapper).top).toBe('92px')
    expect(wrapper.find('.rich-text-stub').text()).toBe('新的第一步')
    expect(wrapper.emitted('update:current')).toEqual([[0]])
  })

  it('连续切步时丢弃迟到的旧测量结果', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    holdQueries = true
    await clickNext(wrapper)
    await nextTick()
    await vi.advanceTimersByTimeAsync(20)
    await flushPromises()
    expect(held.length).toBe(1)
    await clickNext(wrapper)
    await nextTick()
    await vi.advanceTimersByTimeAsync(20)
    await flushPromises()
    expect(held.length).toBe(2)
    // 先返回第一步的迟到结果，不能覆盖当前状态（不能跳到第二步 392px）。
    held[0]()
    await flushPromises()
    await nextTick()
    expect(highlightStyle(wrapper).top).not.toBe('392px')
    held[1]()
    await flushPromises()
    await settleAll()
    expect(highlightStyle(wrapper).top).toBe('592px')
  })

  it('关闭后作废在途测量，重开重新测量', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    holdQueries = true
    await wrapper.setProps({ modelValue: false })
    await nextTick()
    await vi.advanceTimersByTimeAsync(20)
    const pending = held.splice(0)
    holdQueries = false
    pending.forEach((run) => run())
    await flushPromises()
    expect(wrapper.find('.wd-tour').exists()).toBe(false)
    await wrapper.setProps({ modelValue: true })
    await settle()
    expect(wrapper.find('.wd-tour').exists()).toBe(true)
    expect(highlightStyle(wrapper).top).toBe('192px')
  })

  it('卸载时清理计时器与在途查询', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    holdQueries = true
    await clickNext(wrapper)
    await nextTick()
    await vi.advanceTimersByTimeAsync(20)
    const pending = held.splice(0)
    wrapper.unmount()
    expect(() => pending.forEach((run) => run())).not.toThrow()
    await flushPromises()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('WdTour 缺失目标策略', () => {
  beforeEach(() => {
    rects = {}
  })

  it('stop：有界重试后只发 error，保持打开', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settleAll()
    expect(wrapper.emitted('error')).toEqual([[{ message: '无法找到指定的引导元素', element: '#s1' }]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.find('.wd-tour').exists()).toBe(true)
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(4)
  })

  it('zero 尺寸视为尚未布局，重试耗尽后进入缺失策略', async () => {
    rects['#s1'] = { top: 100, left: 100, width: 0, height: 0 }
    const wrapper = mountTour({ modelValue: true })
    await settleAll()
    expect(wrapper.emitted('error')).toHaveLength(1)
  })

  it('skip：error 后自动下一步并测量下一目标', async () => {
    rects['#s2'] = { top: 400, left: 100, width: 160, height: 80 }
    const wrapper = mountTour({ modelValue: true, missingStrategy: 'skip' })
    await settleAll()
    expect(wrapper.emitted('error')).toHaveLength(1)
    expect(wrapper.emitted('next')).toEqual([[{ prevCurrent: 0, current: 1, total: 4, isElementInTop: true }]])
    expect(highlightStyle(wrapper).top).toBe('392px')
  })

  it('全列表缺失时 skip 不无限递归，走到最后一步 finish', async () => {
    const wrapper = mountTour({ modelValue: true, missingStrategy: 'skip' })
    await settleAll()
    expect(wrapper.emitted('finish')).toEqual([[{ current: 3, total: 4 }]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('hide：error 后关闭引导', async () => {
    const wrapper = mountTour({ modelValue: true, missingStrategy: 'hide' })
    await settleAll()
    expect(wrapper.emitted('error')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('空 element 直接跳过，不发 error 也不关闭', async () => {
    const wrapper = mountTour({ modelValue: true, steps: [{ element: '', content: '空目标' }] })
    await settleAll()
    expect(wrapper.emitted('error')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('WdTour 遮罩与点击行为', () => {
  it('mask=false 不绘制分块与阴影，但整屏点击层仍可继续', async () => {
    const wrapper = mountTour({ modelValue: true, mask: false, clickMaskNext: true })
    await settle()
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(0)
    expect(highlightStyle(wrapper).boxShadow).toBe('')
    await wrapper.find('.wd-tour__mask').trigger('click')
    expect(wrapper.emitted('next')?.[0]).toEqual([{ prevCurrent: 0, current: 1, total: 4, isElementInTop: true }])
  })

  it('clickMaskNext=false 时点击遮罩不前进', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    await wrapper.find('.wd-tour__mask').trigger('click')
    expect(wrapper.emitted('next')).toBeUndefined()
  })

  it('maskColor 同时作用于分块与开孔阴影', async () => {
    const wrapper = mountTour({ modelValue: true, maskColor: 'red' })
    await settle()
    expect(styleOf(wrapper, '.wd-tour__mask-block').backgroundColor).toBe('red')
    expect(highlightStyle(wrapper).boxShadow).toBe('')
    if (isApp) expect(styleOf(wrapper, '.wd-tour__corner-ring').borderColor).toBe('red')
    else expect(styleOf(wrapper, '.wd-tour__corner-shadow').boxShadow).toBe('0 0 0 800px red')
  })

  it('横屏重新打开后，阴影按窗口长边更新像素尺寸', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    await wrapper.setProps({ modelValue: false })
    windowSize = { width: 1000, height: 400 }
    await wrapper.setProps({ modelValue: true })
    await settle()
    if (isApp) expect(wrapper.findAll('.wd-tour__mask-block').some((block) => (block.element as HTMLElement).style.width === '1000px')).toBe(true)
    else expect(styleOf(wrapper, '.wd-tour__corner-shadow').boxShadow).toBe('0 0 0 1000px #0000008C')
  })

  it('App 圆角遮罩限制在开孔范围，半径为 0 时不额外绘制圆角', async () => {
    const wrapper = mountTour({ modelValue: true, borderRadius: 9999 })
    await settle()
    if (isApp) {
      // 开孔 176 × 96，圆角最多 48px；圆环内径为 96px，外径为 192px。
      expect(styleOf(wrapper, '.wd-tour__corner').width).toBe('48px')
      expect(styleOf(wrapper, '.wd-tour__corner-ring').width).toBe('192px')
      expect(styleOf(wrapper, '.wd-tour__corner-ring').borderWidth).toBe('48px')
    }
    await wrapper.setProps({ borderRadius: 0 })
    expect(wrapper.findAll('.wd-tour__corner-ring')).toHaveLength(0)
  })

  it('默认按钮的组件 click 无需 DOM 事件对象，第一步推进到第二步', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    wrapper.get('.wd-tour__next').getComponent(WdButton).vm.$emit('click')
    await settle()
    expect(wrapper.get('.wd-tour__next').text()).toContain('下一步(2/4)')
    expect(wrapper.get('.wd-tour__info').text()).toContain('第二步内容')
    expect(wrapper.emitted('change')).toEqual([[{ current: 1 }]])
  })

  it('默认按钮点击只触发一次，不穿透到遮罩', async () => {
    const wrapper = mountTour({ modelValue: true, clickMaskNext: true })
    await settle()
    await clickNext(wrapper)
    expect(wrapper.emitted('next')).toHaveLength(1)
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('插槽按钮点击同样只触发一次，不重复触发遮罩下一步', async () => {
    const wrapper = mountTour({ modelValue: true, clickMaskNext: true }, { next: '<view class="slot-next">自定义下一步</view>' })
    await settle()
    await wrapper.find('.slot-next').trigger('click')
    expect(wrapper.emitted('next')).toHaveLength(1)
  })
})

describe('WdTour 多实例与运行时开关', () => {
  it('同页两个实例各自测量、互不影响；关闭一个不改变另一个', async () => {
    const Host = defineComponent({
      components: { WdTour },
      data: () => ({
        first: true,
        second: true,
        firstSteps: [{ element: '#s1', content: '实例一' }],
        secondSteps: [{ element: '#s4', content: '实例二' }]
      }),
      template: `
        <view>
          <wd-tour v-model="first" :steps="firstSteps" />
          <wd-tour v-model="second" :steps="secondSteps" />
        </view>
      `
    })
    const wrapper = mount(Host, { global: { stubs: { 'rich-text': RichTextView } } })
    await settleAll()
    expect(wrapper.findAll('.wd-tour')).toHaveLength(2)
    const frames = wrapper.findAll('.wd-tour__highlight')
    expect((frames[0].element as HTMLElement).style.top).toBe('192px')
    expect((frames[1].element as HTMLElement).style.top).toBe('692px')
    const tours = wrapper.findAllComponents(WdTour)
    await tours[0].find('.wd-tour__skip .wd-button__native').trigger('click')
    await flushPromises()
    await settle()
    expect(wrapper.findAll('.wd-tour')).toHaveLength(1)
    expect((wrapper.find('.wd-tour__highlight').element as HTMLElement).style.top).toBe('692px')
  })

  it('运行时切换 mask 会收起分块与阴影，保留点击层', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settle()
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(4)
    await wrapper.setProps({ mask: false })
    await settle()
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(0)
    expect(highlightStyle(wrapper).boxShadow).toBe('')
    expect(wrapper.find('.wd-tour__mask').exists()).toBe(true)
  })

  it('点击提示框正文会冒泡到遮罩；clickMaskNext 时按旧版语义前进', async () => {
    const wrapper = mountTour({ modelValue: true, clickMaskNext: true })
    await settle()
    await wrapper.find('.wd-tour__info').trigger('click')
    expect(wrapper.emitted('next')).toHaveLength(1)
  })
})

describe('WdTour 插槽与样式', () => {
  it('content / prev / skip / next / finish 插槽优先于默认内容', async () => {
    const wrapper = mountTour(
      { modelValue: true },
      {
        content: '<view class="slot-content">自定义内容</view>',
        prev: '<view class="slot-prev">上</view>',
        skip: '<view class="slot-skip">关</view>',
        next: '<view class="slot-next">下</view>',
        finish: '<view class="slot-finish">完</view>'
      }
    )
    await wrapper.setProps({ current: 1 })
    await settle()
    expect(wrapper.find('.rich-text-stub').exists()).toBe(false)
    expect(wrapper.find('.slot-content').exists()).toBe(true)
    expect(wrapper.find('.slot-prev').exists()).toBe(true)
    expect(wrapper.find('.slot-skip').exists()).toBe(true)
    expect(wrapper.find('.slot-next').exists()).toBe(true)
    expect(wrapper.find('.slot-finish').exists()).toBe(false)
    expect(wrapper.findAll('.wd-button__native')).toHaveLength(0)
  })

  it('highlight 插槽拿到旧版 elementInfo 样式字符串，并接管开孔', async () => {
    const Host = defineComponent({
      components: { WdTour },
      data: () => ({ show: true, steps: [{ element: '#s1', content: '高亮' }] }),
      template: `
        <wd-tour :model-value="show" :steps="steps" mask-color="rgba(255,0,0,0.6)">
          <template #highlight="{ elementInfo }">
            <view class="custom-highlight" :style="elementInfo" />
          </template>
        </wd-tour>
      `
    })
    const wrapper = mount(Host, { global: { stubs: { 'rich-text': RichTextView } } })
    await settleAll()
    const custom = styleOf(wrapper as unknown as ReturnType<typeof mountTour>, '.custom-highlight')
    expect(custom.top).toBe('192px')
    expect(custom.left).toBe('92px')
    expect(custom.width).toBe('160px')
    expect(custom.height).toBe('80px')
    expect(custom.padding).toBe('8px')
    expect(custom.boxShadow).toBe(isApp ? '' : '0 0 0 800px rgba(255,0,0,0.6)')
    // 原生端使用真实遮罩，避免插槽外扩阴影覆盖开孔；其他端保持插槽接管蒙版。
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(isApp ? 4 : 0)
  })

  it('未测量时 highlight 插槽只拿到过渡样式（旧版防闪烁行为）', async () => {
    rects = {}
    const Host = defineComponent({
      components: { WdTour },
      data: () => ({ show: true, steps: [{ element: '#missing', content: '缺失' }] }),
      template: `
        <wd-tour :model-value="show" :steps="steps" missing-strategy="stop" :duration="0">
          <template #highlight="{ elementInfo }">
            <view class="custom-highlight" :style="elementInfo" />
          </template>
        </wd-tour>
      `
    })
    const wrapper = mount(Host, { global: { stubs: { 'rich-text': RichTextView } } })
    await settleAll()
    const custom = styleOf(wrapper as unknown as ReturnType<typeof mountTour>, '.custom-highlight')
    expect(custom.transition).toBe('0ms all')
  })

  it('highlightStyle 对象覆盖基础开孔样式', async () => {
    const wrapper = mountTour({ modelValue: true, highlightStyle: { border: '2px dashed red', borderRadius: '12px' } })
    await settle()
    const frame = highlightStyle(wrapper)
    expect(frame.border).toContain('2px dashed')
    expect(frame.borderRadius).toBe('12px')
    if (isApp) expect(wrapper.findAll('.wd-tour__corner-ring')).toHaveLength(4)
    else expect(styleOf(wrapper, '.wd-tour__corner-shadow').boxShadow).toContain('#0000008C')
  })

  it('duration=0 时开孔与提示过渡为 0ms', async () => {
    const wrapper = mountTour({ modelValue: true, duration: 0 })
    await settle()
    expect(highlightStyle(wrapper).transitionDuration).toBe('0ms')
    expect(highlightStyle(wrapper).animationDuration).toBe('0ms')
    expect(styleOf(wrapper, '.wd-tour__popover-wrapper').transitionDuration).toBe(isAndroid ? '' : '0ms')
    await wrapper.setProps({ current: 1 })
    await settle()
    expect(highlightStyle(wrapper).top).toBe('392px')
  })
})

describe('WdTour 自动滚动与提示防溢出', () => {
  it('顶部被遮挡时按页面滚动位置与安全偏移滚动，成功后重新测量', async () => {
    rects['#s1'] = { top: 40, left: 100, width: 160, height: 80 }
    scrollTop = 500
    let scrollCalls = 0
    pageScrollTo = vi.fn((options: { scrollTop?: number; duration?: number; success?: () => void }) => {
      scrollCalls += 1
      const call = pageScrollTo.mock.calls[pageScrollTo.mock.calls.length - 1][0] as { scrollTop?: number }
      if (call.scrollTop === 432) rects['#s1'] = { top: 108, left: 100, width: 160, height: 80 }
      options.success?.()
    })
    stubUni()
    const wrapper = mountTour({ modelValue: true, customNav: true, topSafetyOffset: 100 })
    await settleAll()
    expect(scrollCalls).toBe(1)
    const options = pageScrollTo.mock.calls[0][0]
    expect(options.scrollTop).toBe(432)
    expect(options.duration).toBe(300)
    expect(highlightStyle(wrapper).top).toBe('100px')
  })

  it('底部安全偏移不足时向下滚动', async () => {
    rects['#s1'] = { top: 600, left: 100, width: 160, height: 120 }
    scrollTop = 300
    const wrapper = mountTour({ modelValue: true })
    await settleAll()
    const options = pageScrollTo.mock.calls[0][0]
    expect(options.scrollTop).toBe(328)
    expect(options.duration).toBe(300)
    expect(wrapper.find('.wd-tour__mask-block').exists()).toBe(true)
  })

  it('元素在安全区内不调用 pageScrollTo', async () => {
    const wrapper = mountTour({ modelValue: true })
    await settleAll()
    expect(pageScrollTo).not.toHaveBeenCalled()
  })

  it('读不到页面滚动位置时回退到公开 selector + offsetTop', async () => {
    rects['#s1'] = { top: 40, left: 100, width: 160, height: 80 }
    scrollTop = null
    const wrapper = mountTour({ modelValue: true, customNav: true, topSafetyOffset: 100 })
    await settleAll()
    expect(pageScrollTo).toHaveBeenCalledTimes(1)
    expect(pageScrollTo.mock.calls[0][0]).toMatchObject({ selector: '#s1', offsetTop: -108, duration: 300 })
  })

  it('读不到滚动位置且选择器不能用于 pageScrollTo 时保持真实矩形', async () => {
    rects['.page-tour >>> .target'] = { top: 40, left: 100, width: 160, height: 80 }
    scrollTop = null
    const wrapper = mountTour({
      modelValue: true,
      customNav: true,
      topSafetyOffset: 100,
      steps: [{ element: '.page-tour >>> .target', content: '跨组件选择器' }]
    })
    await settleAll()
    expect(pageScrollTo).not.toHaveBeenCalled()
    expect(highlightStyle(wrapper).top).toBe('32px')
  })

  it('duration=0 原样传给 pageScrollTo', async () => {
    rects['#s1'] = { top: 600, left: 100, width: 160, height: 120 }
    scrollTop = 0
    const wrapper = mountTour({ modelValue: true, duration: 0 })
    await settleAll()
    expect(pageScrollTo.mock.calls[0][0].duration).toBe(0)
  })

  it('自定义导航栏未传 topSafetyOffset 时仅在微信读取胶囊顶部作为上边界', async () => {
    rects['#s1'] = { top: 40, left: 100, width: 160, height: 80 }
    scrollTop = 100
    const wrapper = mountTour({ modelValue: true, customNav: true })
    await settleAll()
    if (platform === 'mp-weixin') {
      expect(pageScrollTo).toHaveBeenCalledTimes(1)
      expect(pageScrollTo.mock.calls[0][0].scrollTop).toBe(84)
    } else {
      // App/H5 没有胶囊区域查询：上边界为 0，元素顶部 40 未被遮挡。
      expect(pageScrollTo).not.toHaveBeenCalled()
    }
  })

  it('auto 在下方放不下时翻到上方，并用实测矩形夹紧提示框', async () => {
    popoverRect = { top: 788, left: 68, width: 240, height: 400 }
    const wrapper = mountTour({ modelValue: true })
    await settle()
    await wrapper.setProps({ current: 3 })
    await settleAll()
    const wrapperStyle = styleOf(wrapper, '.wd-tour__popover-wrapper')
    expect(wrapperStyle.bottom).toBe('128px')
    expect(styleOf(wrapper, isAndroid ? '.wd-tour__popover-wrapper' : '.wd-tour__popover').transform).toContain('translate')
  })
})
