import type { ResizeRect } from '../uni_modules/wot-ui-x/components/wd-resize/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdResize from '../uni_modules/wot-ui-x/components/wd-resize/wd-resize.vue'
import { createResizeMonitor, normalizeResizeRect, resolveResizeEmission } from '../uni_modules/wot-ui-x/components/wd-resize/measure'

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'

// 小程序通过 scroll-view 触发测量，App/Web 的 observer 适配另有专门测试。
const sensorTest = it.skipIf(!['mp-weixin', 'mp-alipay'].includes(platform))

type QueryMode = 'ok' | 'null' | 'defer' | 'throw'
type RectSpec = ResizeRect

const state = {
  defaultRect: null as RectSpec | null,
  rects: new Map<string, RectSpec | null>(),
  queues: new Map<string, (RectSpec | null)[]>(),
  mode: 'ok' as QueryMode,
  queries: 0,
  pending: [] as (() => void)[]
}

function rect(width: number, height: number, top = 10, left = 10): RectSpec {
  return { top, bottom: top + height, left, right: left + width, height, width }
}

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let selector = ''
      let scoped = false
      const query = {
        in() {
          scoped = true
          return query
        },
        select(value: string) {
          selector = value
          return { boundingClientRect: () => query }
        },
        exec(callback: (value: unknown) => void) {
          const id = selector.startsWith('#') ? selector.slice(1) : selector
          state.queries++
          const run = () => {
            if (state.mode === 'throw') throw new Error('query failed')
            if (state.mode === 'null') {
              callback(null)
              return
            }
            const queue = state.queues.get(id)
            const value = queue && queue.length > 0 ? queue.shift()! : state.rects.has(id) ? state.rects.get(id)! : state.defaultRect
            callback(value ? [{ ...value }] : null)
          }
          void scoped
          if (state.mode === 'defer') state.pending.push(run)
          else run()
        }
      }
      return query
    }
  })
}

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: {
    direction: { type: String, default: 'vertical' },
    scrollTop: { type: Number, default: 0 },
    scrollLeft: { type: Number, default: 0 },
    showScrollbar: { type: Boolean, default: false }
  },
  setup(_props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub' }, slots.default?.())
  }
})

function mountResize(props: Record<string, unknown> = {}, content = '<view class="target">target</view>') {
  return mount(WdResize, {
    props,
    slots: { default: content },
    global: { components: { 'scroll-view': ScrollViewStub } },
    attachTo: document.body
  })
}

async function flush(rounds = 6) {
  for (let index = 0; index < rounds; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function containerId(wrapper: ReturnType<typeof mountResize>) {
  return wrapper.find('.wd-resize__container').attributes('id') || ''
}

function dispatchSensor(wrapper: ReturnType<typeof mountResize>, modifier: string, detail: Record<string, unknown>) {
  const sensor = wrapper.find(`.wd-resize__sensor--${modifier}`)
  sensor.element.dispatchEvent(new CustomEvent('scroll', { detail }))
}

beforeEach(() => {
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  state.defaultRect = rect(100, 50)
  state.rects.clear()
  state.queues.clear()
  state.mode = 'ok'
  state.queries = 0
  state.pending.length = 0
  stubUni()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('Resize 测量算法（六字段、尺寸去重与版本控制）', () => {
  it('规范六字段 border box；0 是合法尺寸，缺字段/负尺寸不是 0', () => {
    expect(normalizeResizeRect(rect(0, 0, 0, 0))).toEqual({ top: 0, bottom: 0, left: 0, right: 0, height: 0, width: 0 })
    expect(normalizeResizeRect({ top: 10, left: 20, width: 30, height: 40 })).toEqual({
      top: 10,
      bottom: 50,
      left: 20,
      right: 50,
      height: 40,
      width: 30
    })
    expect(normalizeResizeRect(null)).toBeNull()
    expect(normalizeResizeRect({})).toBeNull()
    expect(normalizeResizeRect({ width: 100, height: 50 })).toBeNull()
    expect(normalizeResizeRect({ top: 0, left: 0, width: 100, height: 50, contentRect: { width: 90 } })).not.toBeNull()
    expect(normalizeResizeRect({ top: 0, left: 0, width: -1, height: 50 })).toBeNull()
    expect(normalizeResizeRect({ top: 0, left: 0, width: NaN, height: 50 })).toBeNull()
  })

  it('border box 口径：padding/border 计入尺寸，contentRect 不能冒充 viewport 矩形', () => {
    // 内容 100×60 + 左右 padding 10×2 + 上下 border 5×2 = border box 120×70。
    expect(normalizeResizeRect({ top: 30, left: 20, right: 140, bottom: 100, width: 120, height: 70 })).toEqual({
      top: 30,
      bottom: 100,
      left: 20,
      right: 140,
      height: 70,
      width: 120
    })
    // 只有 contentRect 的宽高、没有 viewport top/left 时是缺测量，不是 0。
    expect(normalizeResizeRect({ width: 100, height: 60, contentRect: { top: 0, left: 0, width: 100, height: 60 } })).toBeNull()
  })

  it('首次通知一次；位置单独变化不通知但保存新坐标；宽高同时变只通知一次', () => {
    const first = rect(100, 50, 10, 10)
    const moved = rect(100, 50, 40, 30)
    const resized = rect(120, 60, 40, 30)

    const initial = resolveResizeEmission(null, first)
    expect(initial.emit).toBe(true)
    expect(initial.rect).toEqual(first)

    const positionOnly = resolveResizeEmission(first, moved)
    expect(positionOnly.emit).toBe(false)
    expect(positionOnly.rect.top).toBe(40)
    expect(positionOnly.rect.left).toBe(30)

    const both = resolveResizeEmission(positionOnly.rect, resized)
    expect(both.emit).toBe(true)
    expect(both.rect).toEqual(resized)

    expect(resolveResizeEmission(both.rect, { ...both.rect }).emit).toBe(false)
  })

  it('并发请求合并且只排队一次；取消后迟到回调不提交', async () => {
    const callbacks: ((value: unknown) => void)[] = []
    const measured: ResizeRect[] = []
    const monitor = createResizeMonitor({
      read: (done) => callbacks.push(done),
      onMeasure: (value) => measured.push(value)
    })

    const first = monitor.request()
    const merged = monitor.request()
    expect(callbacks).toHaveLength(1)
    callbacks[0](rect(100, 50))
    await expect(first).resolves.toEqual(rect(100, 50))
    await expect(merged).resolves.toEqual(rect(100, 50))
    expect(measured).toHaveLength(1)

    // 测量期间只合并了一次后续请求。
    await nextTick()
    expect(callbacks).toHaveLength(2)
    callbacks[1](rect(120, 50))
    await flush()
    expect(measured).toHaveLength(2)

    const cancelled = monitor.request()
    monitor.cancel()
    callbacks[2](rect(200, 200))
    await expect(cancelled).resolves.toBeNull()
    expect(measured).toHaveLength(2)
    monitor.dispose()
  })

  it('cancel 后旧回调晚到不得清掉新请求的超时计时器', async () => {
    vi.useFakeTimers()
    const callbacks: ((value: unknown) => void)[] = []
    const monitor = createResizeMonitor({ read: (done) => callbacks.push(done), onMeasure: () => {} })
    const first = monitor.request()
    monitor.cancel()
    await expect(first).resolves.toBeNull()
    const second = monitor.request()
    expect(callbacks).toHaveLength(2)

    // 旧请求的回调在 cancel 之后、新请求在途时到达。
    callbacks[0](rect(100, 50))
    await vi.advanceTimersByTimeAsync(400)
    await vi.advanceTimersByTimeAsync(60)
    await vi.advanceTimersByTimeAsync(400)
    await vi.advanceTimersByTimeAsync(60)
    await vi.advanceTimersByTimeAsync(400)
    await expect(second).resolves.toBeNull()
    monitor.dispose()
  })

  it('查询超时与失败有界重试，不会用 0 冒充失败', async () => {
    vi.useFakeTimers()
    const failures: string[] = []
    const monitor = createResizeMonitor({
      read: () => {},
      onMeasure: () => {},
      onFailure: (reason) => failures.push(reason),
      timeout: 400,
      retries: 2,
      retryDelay: 60
    })
    const pending = monitor.request()
    await vi.advanceTimersByTimeAsync(400)
    await vi.advanceTimersByTimeAsync(60)
    await vi.advanceTimersByTimeAsync(400)
    await vi.advanceTimersByTimeAsync(60)
    await vi.advanceTimersByTimeAsync(400)
    await expect(pending).resolves.toBeNull()
    expect(failures).toEqual(['query-failed'])
    monitor.dispose()
  })

  it('dispose 终止在途请求与重试，旧回调不再提交', async () => {
    vi.useFakeTimers()
    const callbacks: ((value: unknown) => void)[] = []
    const measured: ResizeRect[] = []
    const monitor = createResizeMonitor({ read: (done) => callbacks.push(done), onMeasure: (value) => measured.push(value) })
    const pending = monitor.request()
    monitor.dispose()
    callbacks[0](rect(100, 50))
    await expect(pending).resolves.toBeNull()
    expect(measured).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(measured).toHaveLength(0)
  })
})

describe('WdResize 组件契约（jsdom 仅验证逻辑，不代表 Vapor/微信原生渲染）', () => {
  it('首次有效测量只通知一次，事件为当时的六字段矩形，root 写入占位尺寸', async () => {
    const wrapper = mountResize()
    await flush()

    const events = wrapper.emitted('resize')
    expect(events).toHaveLength(1)
    expect(events?.[0][0]).toEqual({ top: 10, bottom: 60, left: 10, right: 110, height: 50, width: 100 })

    const root = wrapper.find('.wd-resize').element as HTMLElement
    expect(root.style.width).toBe('100px')
    expect(root.style.height).toBe('50px')
    expect(wrapper.find('.wd-resize__container').exists()).toBe(true)
  })

  it('无变化不通知；位置单独变化不通知；宽高同时变化只通知一次且使用当时坐标', async () => {
    const wrapper = mountResize()
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)

    pageHooks.show.forEach((callback) => callback())
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)

    state.defaultRect = rect(100, 50, 40, 30)
    pageHooks.show.forEach((callback) => callback())
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)

    state.defaultRect = rect(120, 60, 45, 35)
    pageHooks.show.forEach((callback) => callback())
    await flush()
    const events = wrapper.emitted('resize')
    expect(events).toHaveLength(2)
    expect(events?.[1][0]).toEqual({ top: 45, bottom: 105, left: 35, right: 155, height: 60, width: 120 })
  })

  it('首次 0×0 有界重试后作为合法尺寸通知；查询失败不通知也不伪造 0', async () => {
    vi.useFakeTimers()
    state.defaultRect = rect(0, 0, 0, 0)
    const zero = mountResize()
    await flush()
    expect(zero.emitted('resize')).toBeUndefined()
    expect(state.queries).toBe(1)
    await vi.advanceTimersByTimeAsync(60)
    await flush()
    expect(state.queries).toBe(2)
    await vi.advanceTimersByTimeAsync(60)
    await flush()
    expect(state.queries).toBe(3)
    expect(zero.emitted('resize')).toHaveLength(1)
    expect(zero.emitted('resize')?.[0][0]).toEqual({ top: 0, bottom: 0, left: 0, right: 0, height: 0, width: 0 })
    zero.unmount()

    state.queries = 0
    state.defaultRect = null
    const failed = mountResize()
    await flush()
    await vi.advanceTimersByTimeAsync(60)
    await flush()
    await vi.advanceTimersByTimeAsync(60)
    await flush()
    expect(state.queries).toBe(3)
    expect(failed.emitted('resize')).toBeUndefined()
    failed.unmount()
  })

  it('首次查询失败后下一轮成功只通知一次', async () => {
    vi.useFakeTimers()
    const wrapper = mountResize()
    const id = containerId(wrapper)
    state.queues.set(id, [null, rect(100, 50)])
    await flush()
    expect(wrapper.emitted('resize')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(60)
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)
  })

  it('已通知后接受 0×0 作为真实收缩，不再重试', async () => {
    const wrapper = mountResize()
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)
    state.defaultRect = rect(0, 0, 0, 0)
    pageHooks.show.forEach((callback) => callback())
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(2)
    expect(wrapper.emitted('resize')?.[1][0]).toEqual({ top: 0, bottom: 0, left: 0, right: 0, height: 0, width: 0 })
  })

  sensorTest('小程序传感器重置造成的滚动不重复 emit，真实尺寸变化才通知', async () => {
    const wrapper = mountResize()
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)
    const queriesAfterFirst = state.queries

    // 重置后原生夹紧到 100000 - height；当前预期值应被忽略。
    dispatchSensor(wrapper, 'expand-vertical', { scrollTop: 100000 - 50 })
    dispatchSensor(wrapper, 'shrink-vertical', { scrollTop: 1.5 * 50 })
    await flush()
    expect(state.queries).toBe(queriesAfterFirst)
    expect(wrapper.emitted('resize')).toHaveLength(1)

    // 布局变化产生的新位置需要一次测量；尺寸未变则不通知。
    dispatchSensor(wrapper, 'expand-vertical', { scrollTop: 12345 })
    await flush()
    expect(state.queries).toBe(queriesAfterFirst + 1)
    expect(wrapper.emitted('resize')).toHaveLength(1)

    // 重新布防后再次收到重置值仍然忽略，不形成反馈循环。
    dispatchSensor(wrapper, 'expand-vertical', { scrollTop: 100000 - 50 })
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)

    state.defaultRect = rect(100, 80, 10, 10)
    dispatchSensor(wrapper, 'expand-vertical', { scrollTop: 100000 - 80 })
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(2)
    expect(state.queries).toBe(queriesAfterFirst + 2)
    expect(wrapper.emitted('resize')?.[1][0]).toMatchObject({ width: 100, height: 80 })
  })

  it.skipIf(platform !== 'mp-alipay')('支付宝扩张后收缩回初始尺寸，文字换行只改变高度也通知', async () => {
    const initial = rect(80, 60)
    const expanded = rect(160, 100)
    const wrapped = rect(80, 96)
    state.defaultRect = initial
    const wrapper = mountResize()
    await flush()
    state.defaultRect = expanded
    dispatchSensor(wrapper, 'expand-horizontal', { scrollLeft: 100000 - expanded.width })
    await flush()
    state.defaultRect = initial
    dispatchSensor(wrapper, 'shrink-vertical', { scrollTop: 1.5 * initial.height })
    await flush()
    state.defaultRect = wrapped
    dispatchSensor(wrapper, 'expand-vertical', { scrollTop: 100000 - wrapped.height })
    await flush()
    expect(wrapper.emitted('resize')).toEqual([[initial], [expanded], [initial], [wrapped]])
  })

  sensorTest('页面 hide 停止测量与传感器，show 后按新尺寸恢复并继续通知', async () => {
    const wrapper = mountResize()
    await flush()
    expect(wrapper.emitted('resize')).toHaveLength(1)

    state.defaultRect = rect(120, 70, 30, 15)
    pageHooks.hide.forEach((callback) => callback())
    const queriesBeforeHide = state.queries
    dispatchSensor(wrapper, 'expand-vertical', { scrollTop: 1 })
    await flush()
    expect(state.queries).toBe(queriesBeforeHide)
    expect(wrapper.emitted('resize')).toHaveLength(1)

    pageHooks.show.forEach((callback) => callback())
    await flush()
    const events = wrapper.emitted('resize')
    expect(events).toHaveLength(2)
    expect(events?.[1][0]).toMatchObject({ width: 120, height: 70, top: 30, left: 15 })
  })

  it('卸载后迟到查询与重试不写事件', async () => {
    vi.useFakeTimers()
    state.mode = 'defer'
    const wrapper = mountResize()
    await flush()
    expect(state.pending).toHaveLength(1)
    wrapper.unmount()
    state.pending[0]()
    await flush()
    expect(wrapper.emitted('resize')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.emitted('resize')).toBeUndefined()
  })

  it('多实例按各自 id 查询，互不串写', async () => {
    const first = mountResize()
    const second = mountResize()
    const firstId = containerId(first)
    const secondId = containerId(second)
    expect(firstId).not.toBe(secondId)
    state.rects.set(firstId, rect(100, 50))
    state.rects.set(secondId, rect(200, 80, 20, 20))
    await flush()

    expect(first.emitted('resize')?.[0][0]).toMatchObject({ width: 100, height: 50 })
    expect(second.emitted('resize')?.[0][0]).toMatchObject({ width: 200, height: 80, top: 20, left: 20 })
    expect((first.find('.wd-resize').element as HTMLElement).style.width).toBe('100px')
    expect((second.find('.wd-resize').element as HTMLElement).style.width).toBe('200px')
  })

  it('customStyle 覆盖测量尺寸，customClass 与 customContainerClass 各自生效', async () => {
    const wrapper = mountResize({ customClass: 'page-resize__root', customContainerClass: 'page-resize__container', customStyle: 'width:42px;' })
    await flush()
    const root = wrapper.find('.wd-resize')
    expect(root.classes()).toContain('page-resize__root')
    expect((root.element as HTMLElement).style.width).toBe('42px')
    expect(wrapper.find('.wd-resize__container').classes()).toContain('page-resize__container')
  })
})
