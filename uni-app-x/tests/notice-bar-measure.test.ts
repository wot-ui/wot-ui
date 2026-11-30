import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdNoticeBar from '../uni_modules/wot-ui-x/components/wd-notice-bar/wd-notice-bar.vue'
import type { NoticeBarExpose } from '../uni_modules/wot-ui-x/components/wd-notice-bar/types'
import {
  createNoticeBarMeasure,
  isContentTransitionEnd,
  isValidNoticeBarRect,
  normalizeNoticeBarDelay,
  readNoticeBarRects,
  resolveNoticeBarMetrics,
  resolveNoticeBarStep,
  resolveVerticalAdvance,
  type NoticeBarRect,
  type NoticeBarRects
} from '../uni_modules/wot-ui-x/components/wd-notice-bar/measure'

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

enableAutoUnmount(afterEach)

function rect(width: number, height: number, left = 0): NoticeBarRect {
  return { left, top: 0, width, height }
}

function rects(wrap: NoticeBarRect | null, content: NoticeBarRect | null): NoticeBarRects {
  return { wrap, content }
}

describe('NoticeBar 测量几何与请求生命周期（控制器契约）', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('矩形校验拒绝零尺寸、NaN、空值与负数之外的无效坐标', () => {
    expect(isValidNoticeBarRect(rect(10, 10))).toBe(true)
    expect(isValidNoticeBarRect(rect(0, 10))).toBe(false)
    expect(isValidNoticeBarRect(rect(10, 0))).toBe(false)
    expect(isValidNoticeBarRect({ left: 0, top: 0, width: NaN, height: 10 })).toBe(false)
    expect(isValidNoticeBarRect({ left: 0, top: 0, width: Infinity, height: 10 })).toBe(false)
    expect(isValidNoticeBarRect(null)).toBe(false)
  })

  it('指标只接受容器与内容同时有效的一次测量', () => {
    expect(resolveNoticeBarMetrics(rects(rect(200, 20), rect(400, 20)))).toEqual({
      wrapWidth: 200,
      contentWidth: 400,
      contentHeight: 20
    })
    expect(resolveNoticeBarMetrics(null)).toBeNull()
    expect(resolveNoticeBarMetrics(rects(null, rect(400, 20)))).toBeNull()
    expect(resolveNoticeBarMetrics(rects(rect(200, 20), null))).toBeNull()
    expect(resolveNoticeBarMetrics(rects(rect(0, 20), rect(400, 20)))).toBeNull()
    expect(resolveNoticeBarMetrics(rects(rect(200, 20), rect(400, 0)))).toBeNull()
  })

  it('横向首次为 -contentWidth，循环为 (wrap + content) / speed；纵向按行高', () => {
    const metrics = { wrapWidth: 100, contentWidth: 300, contentHeight: 140 }
    expect(
      resolveNoticeBarStep({ direction: 'horizontal', scrollable: true, speed: 50, delay: 1, textCount: 1, index: 0, metrics }, 'start')
    ).toEqual({ axis: 'x', translate: -300, duration: 6, delay: 1 })
    expect(resolveNoticeBarStep({ direction: 'horizontal', scrollable: true, speed: 50, delay: 1, textCount: 1, index: 0, metrics }, 'loop')).toEqual(
      { axis: 'x', translate: -300, duration: 8, delay: 1 }
    )

    const vertical = { direction: 'vertical' as const, scrollable: true, speed: 50, delay: 3, textCount: 6, metrics }
    expect(resolveNoticeBarStep({ ...vertical, index: 0 }, 'start')).toEqual({
      axis: 'y',
      translate: -20,
      duration: 0.4,
      delay: 3
    })
    expect(resolveNoticeBarStep({ ...vertical, index: 2 }, 'loop')).toEqual({
      axis: 'y',
      translate: -60,
      duration: 0.4,
      delay: 3
    })
  })

  it('speed<=0、不可滚动、空内容、单条竖向与非法尺寸都返回静止', () => {
    const metrics = { wrapWidth: 100, contentWidth: 300, contentHeight: 100 }
    const horizontal = {
      direction: 'horizontal' as const,
      scrollable: true,
      speed: 50,
      delay: 0,
      textCount: 1,
      index: 0,
      metrics
    }
    expect(resolveNoticeBarStep({ ...horizontal, speed: 0 }, 'start')).toBeNull()
    expect(resolveNoticeBarStep({ ...horizontal, speed: -10 }, 'start')).toBeNull()
    expect(resolveNoticeBarStep({ ...horizontal, speed: Number.NaN }, 'start')).toBeNull()
    expect(resolveNoticeBarStep({ ...horizontal, scrollable: false }, 'start')).toBeNull()
    expect(resolveNoticeBarStep({ ...horizontal, textCount: 0 }, 'start')).toBeNull()
    expect(resolveNoticeBarStep({ ...horizontal, metrics: { ...metrics, contentWidth: 0 } }, 'start')).toBeNull()

    const vertical = { ...horizontal, direction: 'vertical' as const, textCount: 1 }
    expect(resolveNoticeBarStep(vertical, 'start')).toBeNull()
    expect(resolveNoticeBarStep({ ...vertical, textCount: 0 }, 'start')).toBeNull()
    expect(resolveNoticeBarStep({ ...vertical, textCount: 2, metrics: { ...metrics, contentHeight: 0 } }, 'start')).toBeNull()
  })

  it('负数或非有限延迟按 0 处理，正延迟原样保留', () => {
    expect(normalizeNoticeBarDelay(-1)).toBe(0)
    expect(normalizeNoticeBarDelay(Number.NaN)).toBe(0)
    expect(normalizeNoticeBarDelay(Infinity)).toBe(0)
    expect(normalizeNoticeBarDelay(0)).toBe(0)
    expect(normalizeNoticeBarDelay(2.5)).toBe(2.5)
  })

  it('竖向越界回到首条并标记瞬时跳回', () => {
    expect(resolveVerticalAdvance(0, 2)).toEqual({ index: 1, jump: false })
    expect(resolveVerticalAdvance(1, 2)).toEqual({ index: 0, jump: true })
    expect(resolveVerticalAdvance(0, 1)).toEqual({ index: 0, jump: true })
  })

  it('transitionend 只接受内容节点自身的 transform/all 事件', () => {
    const content = { id: 'content' }
    const child = { id: 'row-0' }
    expect(isContentTransitionEnd({ target: content, currentTarget: content, propertyName: 'transform' }, 'content')).toBe(true)
    expect(isContentTransitionEnd({ target: content, currentTarget: content, propertyName: 'all' }, 'content')).toBe(true)
    expect(isContentTransitionEnd({ target: content, currentTarget: content }, 'content')).toBe(true)
    expect(isContentTransitionEnd({ target: content, currentTarget: content, propertyName: '' }, 'content')).toBe(true)
    expect(isContentTransitionEnd({ target: child, currentTarget: content, propertyName: 'transform' }, 'content')).toBe(false)
    expect(isContentTransitionEnd({ target: content, currentTarget: content, propertyName: 'opacity' }, 'content')).toBe(false)
    expect(isContentTransitionEnd({ target: { id: 'other' }, currentTarget: content }, 'content')).toBe(false)
    expect(isContentTransitionEnd({ target: content, currentTarget: { id: 'other' } }, 'content')).toBe(false)
    expect(isContentTransitionEnd({ target: { id: 'content' }, currentTarget: { id: 'content' } }, 'content')).toBe(true)
    expect(isContentTransitionEnd(null, 'content')).toBe(false)
    expect(isContentTransitionEnd('transitionend', 'content')).toBe(false)
  })

  it('控制器首次测量提交尺寸，零尺寸与读取异常返回 null', async () => {
    const ok = createNoticeBarMeasure((done) => done(rects(rect(200, 20), rect(400, 20))))
    await expect(ok.measure()).resolves.toEqual({ wrapWidth: 200, contentWidth: 400, contentHeight: 20 })
    ok.dispose()

    const zero = createNoticeBarMeasure((done) => done(rects(rect(0, 0), rect(0, 0))))
    await expect(zero.measure()).resolves.toBeNull()
    zero.dispose()

    const thrown = createNoticeBarMeasure(() => {
      throw new Error('reader failed')
    })
    await expect(thrown.measure()).resolves.toBeNull()
    thrown.dispose()
  })

  it('500ms 无回调按超时结束，超时后晚到回调不再提交', async () => {
    vi.useFakeTimers()
    let finish: ((value: NoticeBarRects | null) => void) | undefined
    const controller = createNoticeBarMeasure((done) => {
      finish = done
    })
    const pending = controller.measure()
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeNull()
    finish?.(rects(rect(200, 20), rect(400, 20)))
    await nextTick()
    controller.dispose()
  })

  it('新请求取消旧请求，旧回调晚到不覆盖最新结果', async () => {
    const callbacks: ((value: NoticeBarRects | null) => void)[] = []
    const controller = createNoticeBarMeasure((done) => {
      callbacks.push(done)
    })
    const first = controller.measure()
    const second = controller.measure()
    callbacks[0](rects(rect(10, 10), rect(20, 10)))
    await expect(first).resolves.toBeNull()
    callbacks[1](rects(rect(200, 20), rect(400, 20)))
    await expect(second).resolves.toEqual({ wrapWidth: 200, contentWidth: 400, contentHeight: 20 })
    controller.dispose()
  })

  it('cancel 与 dispose 终止在途请求，dispose 后不再发起查询', async () => {
    const callbacks: ((value: NoticeBarRects | null) => void)[] = []
    let calls = 0
    const controller = createNoticeBarMeasure((done) => {
      calls++
      callbacks.push(done)
    })

    const cancelled = controller.measure()
    controller.cancel()
    await expect(cancelled).resolves.toBeNull()
    callbacks[0](rects(rect(200, 20), rect(400, 20)))
    expect(calls).toBe(1)

    controller.dispose()
    await expect(controller.measure()).resolves.toBeNull()
    expect(calls).toBe(1)
  })

  it('readNoticeBarRects 使用实例作用域与两个内部选择器，缺失或异常都回调 null', () => {
    const scope = { marker: true }
    const selectors: string[] = []
    let receivedScope: unknown
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in(value: unknown) {
            receivedScope = value
            return query
          },
          select(selector: string) {
            selectors.push(selector)
            return { boundingClientRect: () => query }
          },
          exec(callback: (value: unknown) => void) {
            callback([rect(200, 20), rect(400, 20)])
          }
        }
        return query
      }
    })
    let result: NoticeBarRects | null | undefined
    readNoticeBarRects(scope, 'wrap-node', 'content-node', (value) => (result = value))
    expect(receivedScope).toBe(scope)
    expect(selectors).toEqual(['#wrap-node', '#content-node'])
    expect(result).toEqual({ wrap: rect(200, 20), content: rect(400, 20) })

    let short: NoticeBarRects | null | undefined
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in: () => query,
          select: () => ({ boundingClientRect: () => query }),
          exec: (callback: (value: unknown) => void) => callback([rect(200, 20)])
        }
        return query
      }
    })
    readNoticeBarRects(scope, 'wrap-node', 'content-node', (value) => (short = value))
    expect(short).toBeNull()

    vi.unstubAllGlobals()
    let missing: NoticeBarRects | null | undefined
    readNoticeBarRects(scope, 'wrap-node', 'content-node', (value) => (missing = value))
    expect(missing).toBeNull()

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        throw new Error('query failed')
      }
    })
    let failed: NoticeBarRects | null | undefined
    readNoticeBarRects(scope, 'wrap-node', 'content-node', (value) => (failed = value))
    expect(failed).toBeNull()
  })
})

interface RectSize {
  width: number
  height: number
}

const state = {
  wrap: { width: 200, height: 20 } as RectSize | null,
  content: { width: 400, height: 20 } as RectSize | null,
  mode: 'ok' as 'ok' | 'throw' | 'null' | 'defer',
  queries: 0,
  callbacks: [] as ((value: unknown) => void)[]
}

function toRect(size: RectSize | null, left: number) {
  if (!size) return null
  return { left, top: 0, width: size.width, height: size.height }
}

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      state.queries++
      const selectors: string[] = []
      let root: Element | undefined
      const query = {
        in(scope: { $el: Element }) {
          root = scope.$el
          return query
        },
        select(selector: string) {
          selectors.push(selector)
          return { boundingClientRect: () => query }
        },
        exec(callback: (value: unknown) => void) {
          if (state.mode === 'throw') throw new Error('query failed')
          const nodesExist = selectors.length === 2 && selectors.every((selector) => root?.querySelector(selector))
          const value = state.mode === 'null' || !nodesExist ? null : [toRect(state.wrap, 0), toRect(state.content, 100)]
          if (state.mode === 'defer') state.callbacks.push(callback)
          else callback(value)
        }
      }
      return query
    }
  })
}

function flushCallbacks(value?: unknown) {
  const callbacks = state.callbacks
  state.callbacks = []
  for (const callback of callbacks) callback(value)
}

/** 只结束最早的一次在途请求，用来验证过期回调不会提交。 */
function flushFirst(value: unknown) {
  const callback = state.callbacks.shift()
  callback?.(value)
}

describe('NoticeBar 组件测量生命周期（jsdom 契约，不代表原生实现）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    pageHooks.show.length = 0
    pageHooks.hide.length = 0
    state.wrap = { width: 200, height: 20 }
    state.content = { width: 400, height: 20 }
    state.mode = 'ok'
    state.queries = 0
    state.callbacks = []
    stubUni()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  async function settle() {
    for (let index = 0; index < 12; index++) await nextTick()
  }

  function mountBar(props: Record<string, unknown> = {}) {
    return mount(WdNoticeBar, { props: { delay: 0, ...props } })
  }

  function style(wrapper: ReturnType<typeof mountBar>) {
    return (wrapper.get('.wd-notice-bar__content').element as HTMLElement).style
  }

  it('挂载后完成首次测量并按 speed 写入首段位移与时长', async () => {
    const wrapper = mountBar({ text: 'hello' })
    await settle()
    expect(state.queries).toBe(1)
    expect(style(wrapper).transform).toBe('translateX(-400px)')
    expect(style(wrapper).transition).toBe('all 8s linear 0s')
  })

  it('0 尺寸有界重试后保持静止，reset 可重新测量并恢复', async () => {
    state.content = { width: 0, height: 20 }
    const wrapper = mountBar({ text: 'hello' })
    await settle()
    await vi.advanceTimersByTimeAsync(200)
    await settle()
    expect(style(wrapper).transform).toBe('translateX(0px)')
    expect(state.queries).toBeGreaterThanOrEqual(2)

    state.content = { width: 300, height: 20 }
    ;(wrapper.vm as unknown as NoticeBarExpose).reset()
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-300px)')
  })

  it('循环中途测量失败时横向跳回起点，不留下空白容器', async () => {
    state.wrap = { width: 50, height: 20 }
    state.content = { width: 100, height: 20 }
    const wrapper = mountBar({ text: ['a', 'b'], speed: 50 })
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-100px)')

    state.mode = 'null'
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    expect(style(wrapper).transform).toBe('translateX(51px)')
    await vi.advanceTimersByTimeAsync(200)
    await settle()
    expect(style(wrapper).transform).toBe('translateX(0px)')
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1])
  })

  it('查询失败不写 NaN/undefined，也不进入循环', async () => {
    state.mode = 'throw'
    const wrapper = mountBar({ text: ['a', 'b'], direction: 'vertical' })
    await settle()
    await vi.advanceTimersByTimeAsync(1000)
    await settle()
    expect(style(wrapper).transform).toBe('translateY(0px)')
    expect(wrapper.get('.wd-notice-bar__content').attributes('style') || '').not.toMatch(/NaN|undefined|Infinity/)
    expect(wrapper.emitted('next')).toBeUndefined()
  })

  it('循环查询超时后自动恢复当前条，不重复 next；隐藏后取消恢复请求', async () => {
    state.content = { width: 100, height: 20 }
    const wrapper = mountBar({ text: ['a', 'b'], speed: 50 })
    await settle()
    state.mode = 'defer'
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    await vi.advanceTimersByTimeAsync(1700)
    await settle()
    expect(style(wrapper).transform).toBe('translateX(0px)')
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1])

    // 模拟微信桥接恢复；旧请求的迟到结果不得覆盖当前条的新尺寸。
    state.mode = 'ok'
    state.content = { width: 80, height: 20 }
    await vi.advanceTimersByTimeAsync(1000)
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-80px)')
    flushCallbacks([toRect({ width: 200, height: 20 }, 0), toRect({ width: 900, height: 20 }, 100)])
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-80px)')
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1])

    state.mode = 'defer'
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    await vi.advanceTimersByTimeAsync(1700)
    pageHooks.hide[0]()
    const queries = state.queries
    await vi.advanceTimersByTimeAsync(10000)
    expect(state.queries).toBe(queries)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('延迟回调在卸载后不写入状态、不补发 next/click', async () => {
    state.mode = 'defer'
    const wrapper = mountBar({ text: ['a', 'b'], direction: 'vertical' })
    await settle()
    expect(state.callbacks).toHaveLength(1)
    wrapper.unmount()
    flushCallbacks([toRect({ width: 200, height: 20 }, 0), toRect({ width: 400, height: 60 }, 100)])
    await settle()
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.emitted('next')).toBeUndefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('动态 text 取消旧测量，只提交最新一次结果', async () => {
    state.mode = 'defer'
    const wrapper = mountBar({ text: 'old' })
    await settle()
    expect(state.callbacks).toHaveLength(1)

    state.content = { width: 500, height: 20 }
    await wrapper.setProps({ text: 'new' })
    await settle()
    expect(state.callbacks).toHaveLength(2)

    flushFirst([toRect({ width: 200, height: 20 }, 0), toRect({ width: 400, height: 20 }, 100)])
    await settle()
    expect(style(wrapper).transform).toBe('translateX(0px)')

    flushFirst([toRect({ width: 200, height: 20 }, 0), toRect({ width: 500, height: 20 }, 100)])
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-500px)')
  })

  it('动态 direction 切换后改为竖向行高，切换 scrollable 后开始/停止位移', async () => {
    const wrapper = mountBar({ text: ['a', 'b'], scrollable: false })
    await settle()
    expect(state.queries).toBe(0)
    expect(style(wrapper).transform).toBe('translateX(0px)')

    await wrapper.setProps({ scrollable: true })
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-400px)')

    state.content = { width: 400, height: 60 }
    await wrapper.setProps({ direction: 'vertical' })
    await settle()
    expect(style(wrapper).transform).toBe('translateY(-20px)')

    await wrapper.setProps({ direction: 'horizontal' })
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-400px)')
  })

  it('动态 speed 与 delay 重算位移时长和延迟', async () => {
    const wrapper = mountBar({ text: 'hello', speed: 50 })
    await settle()
    expect(style(wrapper).transition).toBe('all 8s linear 0s')

    await wrapper.setProps({ speed: 100 })
    await settle()
    expect(style(wrapper).transition).toBe('all 4s linear 0s')

    await wrapper.setProps({ delay: 2 })
    await settle()
    expect(style(wrapper).transition).toBe('all 4s linear 2s')

    await wrapper.setProps({ speed: 0 })
    await settle()
    expect(style(wrapper).transform).toBe('translateX(0px)')
  })

  it('transitionend 过滤子节点冒泡、非 transform 属性与重复事件', async () => {
    state.content = { width: 200, height: 60 }
    const wrapper = mountBar({ text: ['a', 'b'], direction: 'vertical' })
    await settle()

    await wrapper.get('[id$="-row-0"]').trigger('transitionend', { propertyName: 'transform' })
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'opacity' })
    expect(wrapper.emitted('next')).toBeUndefined()

    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    // 第二次相同事件发生在 20ms 推进前，应被单次结束标志忽略。
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    await vi.advanceTimersByTimeAsync(20)
    await settle()
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1])
  })

  it('带延迟时忽略早于延迟结束的迟到 transitionend', async () => {
    state.content = { width: 200, height: 60 }
    const wrapper = mountBar({ text: ['a', 'b'], direction: 'vertical', delay: 1 })
    await settle()

    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    expect(wrapper.emitted('next')).toBeUndefined()

    await vi.advanceTimersByTimeAsync(1000)
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    await vi.advanceTimersByTimeAsync(20)
    await settle()
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1])
  })

  it('页面 hide 取消计时与测量，show 只重播一次且不重复查询', async () => {
    const wrapper = mountBar({ text: 'hello' })
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-400px)')

    pageHooks.hide[0]()
    await settle()
    expect(style(wrapper).transform).toBe('translateX(0px)')
    const afterHide = state.queries
    await vi.advanceTimersByTimeAsync(10000)
    expect(wrapper.emitted('next')).toBeUndefined()
    expect(state.queries).toBe(afterHide)

    state.content = { width: 500, height: 20 }
    pageHooks.show[0]()
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-500px)')
    const afterShow = state.queries

    pageHooks.show[0]()
    await settle()
    expect(state.queries).toBe(afterShow)
  })

  it('reset 取消在途测量并从头测量，旧回调不覆盖新状态', async () => {
    state.mode = 'defer'
    const wrapper = mountBar({ text: 'hello' })
    await settle()
    expect(state.callbacks).toHaveLength(1)

    state.content = { width: 300, height: 20 }
    ;(wrapper.vm as unknown as NoticeBarExpose).reset()
    await settle()
    expect(state.callbacks).toHaveLength(2)
    expect(style(wrapper).transform).toBe('translateX(0px)')

    flushFirst([toRect({ width: 200, height: 20 }, 0), toRect({ width: 400, height: 20 }, 100)])
    await settle()
    expect(style(wrapper).transform).toBe('translateX(0px)')

    flushFirst([toRect({ width: 200, height: 20 }, 0), toRect({ width: 300, height: 20 }, 100)])
    await settle()
    expect(style(wrapper).transform).toBe('translateX(-300px)')
  })

  it('卸载清理计时器，之后不再产生 next/click 或状态写入', async () => {
    state.content = { width: 100, height: 60 }
    const wrapper = mountBar({ text: ['a', 'b'], direction: 'vertical' })
    await settle()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(20000)
    expect(wrapper.emitted('next')).toBeUndefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })
})
