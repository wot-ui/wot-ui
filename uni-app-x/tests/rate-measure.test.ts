import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdRate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import { createRateMeasure, hitTestRate, isValidRateRect, type RateRect, type RateRects } from '../uni_modules/wot-ui-x/components/wd-rate/measure'

enableAutoUnmount(afterEach)

type QueryMode = 'sync' | 'delay' | 'fail'

let queryMode: QueryMode
let pendingQueries: (() => void)[]
let provideRects: (scopeKey: string, index: number) => RateRect | null

function rect(left: number, width = 24, height = 24): RateRect {
  return { left, top: 0, width, height }
}

/** 只模拟本组件真实使用的 selector query 形态；不是 uni-app x 渲染或真手势。 */
function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let scope: { $el?: { className?: string } } | undefined
      const ids: string[] = []
      const query = {
        in(value: typeof scope) {
          scope = value
          return query
        },
        select(selector: string) {
          const matched = /-item-(\d+)$/.exec(selector)
          ids.push(matched ? matched[1] : '-1')
          return { boundingClientRect: () => query }
        },
        exec(callback: (rects: unknown) => void) {
          const key = String(scope?.$el?.className || '')
          const rects = ids.map((id) => {
            const index = Number(id)
            return Number.isInteger(index) && index >= 0 ? provideRects(key, index) : null
          })
          if (queryMode === 'delay') {
            pendingQueries.push(() => callback(rects))
            return
          }
          callback(queryMode === 'fail' ? null : rects)
        }
      }
      return query
    }
  })
}

function releaseQuery() {
  const next = pendingQueries.shift()
  next?.()
}

beforeEach(() => {
  queryMode = 'sync'
  pendingQueries = []
  provideRects = (_key, index) => rect(index * 30)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

function fireTouch(element: Element, type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', clientX = 0, clientY = 10) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, {
    touches: type === 'touchend' || type === 'touchcancel' ? [] : [{ clientX, clientY }],
    changedTouches: [{ clientX, clientY }]
  })
  const preventDefault = vi.fn()
  event.preventDefault = preventDefault
  element.dispatchEvent(event)
  return preventDefault
}

function rootOf(wrapper: VueWrapper) {
  return wrapper.find('.wd-rate').element
}

function mountRate(props: Record<string, unknown> = {}) {
  return mount(WdRate, { props })
}

describe('Rate 命中测试（纯算法）', () => {
  it('矩形校验拒绝零尺寸、负尺寸、NaN、无穷值与空值', () => {
    expect(isValidRateRect(rect(0))).toBe(true)
    expect(isValidRateRect(rect(0, 0))).toBe(false)
    expect(isValidRateRect(rect(0, -10))).toBe(false)
    expect(isValidRateRect(rect(0, 24, 0))).toBe(false)
    expect(isValidRateRect({ left: 0, top: NaN, width: 24, height: 24 })).toBe(false)
    expect(isValidRateRect({ left: Infinity, top: 0, width: 24, height: 24 })).toBe(false)
    expect(isValidRateRect(null)).toBe(false)
    expect(isValidRateRect(undefined)).toBe(false)
  })

  it('按 left..left+width 命中最先的有效星星，间距与两端之外不更新', () => {
    const rects = [rect(0), rect(30), rect(60)]
    expect(hitTestRate(rects, 0, false)).toEqual({ index: 0, half: false, value: 1 })
    expect(hitTestRate(rects, 24, false)).toEqual({ index: 0, half: false, value: 1 })
    expect(hitTestRate(rects, 25, false)).toBeNull()
    expect(hitTestRate(rects, 29, false)).toBeNull()
    expect(hitTestRate(rects, 30, false)).toEqual({ index: 1, half: false, value: 2 })
    expect(hitTestRate(rects, 84, false)).toEqual({ index: 2, half: false, value: 3 })
    expect(hitTestRate(rects, 85, false)).toBeNull()
    expect(hitTestRate(rects, -1, false)).toBeNull()
  })

  it('左半区为半星，边界中点归全星；allowHalf=false 时全为整星', () => {
    expect(hitTestRate([rect(0)], 0, true)).toEqual({ index: 0, half: true, value: 0.5 })
    expect(hitTestRate([rect(0)], 11.9, true)).toEqual({ index: 0, half: true, value: 0.5 })
    expect(hitTestRate([rect(0)], 12, true)).toEqual({ index: 0, half: false, value: 1 })
    expect(hitTestRate([rect(0)], 12, false)).toEqual({ index: 0, half: false, value: 1 })
  })

  it('无效矩形不参与命中且不打乱后续索引；空结果与非法触点返回 null', () => {
    const rects: RateRects = [null, rect(30), { left: 60, top: 0, width: 0, height: 24 }]
    expect(hitTestRate(rects, 30, false)).toEqual({ index: 1, half: false, value: 2 })
    expect(hitTestRate(rects, 60, false)).toBeNull()
    expect(hitTestRate(null, 30, false)).toBeNull()
    expect(hitTestRate([], 30, false)).toBeNull()
    expect(hitTestRate([rect(0)], NaN, false)).toBeNull()
  })

  it('space=0 时相邻边界重合仍取先命中的星星，不吸附', () => {
    expect(hitTestRate([rect(0), rect(24)], 24, false)).toEqual({ index: 0, half: false, value: 1 })
  })
})

describe('Rate 测量控制器（请求代次/超时/卸载）', () => {
  it('结果数量与本次 ids 不一致时提交 null，避免索引错位', async () => {
    const commit = vi.fn()
    const controller = createRateMeasure((_ids, done) => done([rect(0)]), commit)
    expect(await controller.update(['a', 'b'])).toBeNull()
    expect(commit).toHaveBeenLastCalledWith(null)
  })

  it('新请求取消旧请求，旧回调不再提交过期位置', async () => {
    const callbacks: ((rects: RateRects) => void)[] = []
    const commit = vi.fn()
    const controller = createRateMeasure((_ids, done) => callbacks.push(done), commit)

    const first = controller.update(['a'])
    const second = controller.update(['a'])
    await first
    callbacks[0]([rect(999)])
    expect(commit).not.toHaveBeenCalled()

    callbacks[1]([rect(0)])
    await second
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenLastCalledWith([rect(0)])
    controller.dispose()
  })

  it('读取抛错按失败提交 null', async () => {
    const commit = vi.fn()
    const controller = createRateMeasure(() => {
      throw new Error('query failed')
    }, commit)
    expect(await controller.update(['a'])).toBeNull()
    expect(commit).toHaveBeenLastCalledWith(null)
  })

  it('无回调按超时提交 null，超时后晚到回调无效', async () => {
    vi.useFakeTimers()
    const commit = vi.fn()
    let late: ((rects: RateRects) => void) | undefined
    const controller = createRateMeasure((_ids, done) => {
      late = done
    }, commit)
    const pending = controller.update(['a'])

    await vi.advanceTimersByTimeAsync(500)
    await pending
    expect(commit).toHaveBeenLastCalledWith(null)
    expect(vi.getTimerCount()).toBe(0)

    late?.([rect(0)])
    expect(commit).toHaveBeenCalledTimes(1)
    controller.dispose()
  })

  it('reset 清空矩形；dispose 后晚到结果与再次 update 都不再提交', async () => {
    const commit = vi.fn()
    const callbacks: ((rects: RateRects) => void)[] = []
    const controller = createRateMeasure((_ids, done) => callbacks.push(done), commit)

    const pending = controller.update(['a'])
    controller.reset()
    expect(commit).toHaveBeenLastCalledWith(null)

    callbacks[0]([rect(0)])
    await pending
    expect(commit).toHaveBeenCalledTimes(1)

    controller.dispose()
    expect(await controller.update(['a'])).toBeNull()
    expect(commit).toHaveBeenCalledTimes(1)
  })

  it('同页两个实例的控制器各自提交自己的矩形', async () => {
    const a: RateRects[] = []
    const b: RateRects[] = []
    const first = createRateMeasure(
      (ids, done) => done(ids.map((_, index) => rect(index * 24))),
      (value) => a.push(value)
    )
    const second = createRateMeasure(
      (ids, done) => done(ids.map((_, index) => rect(100 + index * 30, 30))),
      (value) => b.push(value)
    )

    await Promise.all([first.update(['a0', 'a1']), second.update(['b0', 'b1', 'b2'])])
    expect(a[0]).toEqual([rect(0), rect(24)])
    expect(b[0]).toEqual([rect(100, 30), rect(130, 30), rect(160, 30)])

    first.dispose()
    second.dispose()
  })
})

describe('Rate 组件手势：测量、半星、去重与多实例（jsdom 契约）', () => {
  it('竖向滚动取消评分且不阻止页面滚动或留下合成点击', async () => {
    stubUni()
    const wrapper = mountRate({ modelValue: 1 })
    const root = rootOf(wrapper)
    fireTouch(root, 'touchstart', 5, 10)
    await nextTick()
    const prevented = fireTouch(root, 'touchmove', 8, 50)
    fireTouch(root, 'touchmove', 65, 60)
    fireTouch(root, 'touchend', 65, 60)
    await nextTick()
    await wrapper.findAll('.wd-rate__zone--rest')[2].trigger('click')
    expect(prevented).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it.each(['disabled', 'readonly'])('测量等待期间切换 %s 会取消待提交触点', async (prop) => {
    queryMode = 'delay'
    stubUni()
    const wrapper = mountRate({ modelValue: 1 })
    const root = rootOf(wrapper)
    fireTouch(root, 'touchstart', 5)
    fireTouch(root, 'touchmove', 65)
    await wrapper.setProps({ [prop]: true })
    while (pendingQueries.length) releaseQuery()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('touchstart 测量后横拖左半区/右半区分别给半星与整星，间距和范围外不更新', async () => {
    stubUni()
    const wrapper = mountRate({ modelValue: 1, allowHalf: true })
    const root = rootOf(wrapper)

    fireTouch(root, 'touchstart', 5)
    await nextTick()

    const movePrevented = fireTouch(root, 'touchmove', 35)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[1.5]])

    fireTouch(root, 'touchmove', 35)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

    fireTouch(root, 'touchmove', 25)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

    fireTouch(root, 'touchmove', 54)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[1.5], [2]])

    fireTouch(root, 'touchmove', 1000)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toHaveLength(2)
    expect(movePrevented).not.toHaveBeenCalled()
  })

  it('拖动不触发 clearable 清空，即使停在最小值', async () => {
    stubUni()
    const wrapper = mountRate({ modelValue: 1, clearable: true })
    const root = rootOf(wrapper)

    fireTouch(root, 'touchstart', 5)
    await nextTick()
    fireTouch(root, 'touchmove', 5)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])
  })

  it('拖动后合成的 click 被过滤，独立的再次点击不受影响', async () => {
    stubUni()
    const wrapper = mountRate({ modelValue: 1 })
    const root = rootOf(wrapper)

    fireTouch(root, 'touchstart', 5)
    await nextTick()
    fireTouch(root, 'touchmove', 35)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[2]])

    await wrapper.findAll('.wd-rate__zone--rest')[3].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

    await wrapper.findAll('.wd-rate__zone--rest')[3].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[2], [4]])
  })

  it('测量未返回时只补算最近触点一次，不追放历史位置', async () => {
    queryMode = 'delay'
    stubUni()
    const wrapper = mountRate({ modelValue: 1, allowHalf: true })
    const root = rootOf(wrapper)

    fireTouch(root, 'touchstart', 5)
    fireTouch(root, 'touchmove', 35)
    fireTouch(root, 'touchmove', 65)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()

    releaseQuery()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[2.5]])
  })

  it('新请求取消旧请求：旧测量晚到不会提交，最新测量只补算一次', async () => {
    queryMode = 'delay'
    stubUni()
    const wrapper = mountRate({ modelValue: 1, allowHalf: true })
    const root = rootOf(wrapper)

    fireTouch(root, 'touchstart', 5)
    fireTouch(root, 'touchend', 5)
    fireTouch(root, 'touchstart', 5)
    await nextTick()

    // 两个请求都未返回时先释放第一个（已被取消），不应提交。
    releaseQuery()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()

    fireTouch(root, 'touchmove', 65)
    releaseQuery()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[2.5]])
  })

  it('每次手势重新测量：两次手势之间布局变化后不会按旧位置命中', async () => {
    queryMode = 'delay'
    stubUni()
    const wrapper = mountRate({ modelValue: 1, allowHalf: true })
    const root = rootOf(wrapper)

    fireTouch(root, 'touchstart', 5)
    releaseQuery()
    await nextTick()
    fireTouch(root, 'touchmove', 20)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])

    fireTouch(root, 'touchend', 20)
    // 整排星星右移 100px，且该变化不经过任何 prop 更新。
    provideRects = (_key, index) => rect(100 + index * 30)
    fireTouch(root, 'touchstart', 105)
    fireTouch(root, 'touchmove', 135)
    await nextTick()
    releaseQuery()
    await nextTick()
    // 旧布局下 135 会命中第 5 颗；新布局第 1 颗从 130 开始，135 在左半区。
    expect(wrapper.emitted('update:modelValue')).toEqual([[1], [1.5]])
  })

  it('多实例各自测量自己的星星，互不覆盖', async () => {
    provideRects = (key, index) => {
      if (!key.includes('rate-b')) return rect(index * 30)
      return rect(200 + index * 30)
    }
    stubUni()
    const first = mountRate({ modelValue: 1, allowHalf: true, customClass: 'rate-a' })
    const second = mountRate({ modelValue: 1, allowHalf: true, customClass: 'rate-b' })

    fireTouch(rootOf(first), 'touchstart', 5)
    await nextTick()
    fireTouch(rootOf(first), 'touchmove', 65)
    await nextTick()
    expect(first.emitted('update:modelValue')).toEqual([[2.5]])
    expect(second.emitted('update:modelValue')).toBeFalsy()

    fireTouch(rootOf(second), 'touchstart', 205)
    await nextTick()
    fireTouch(rootOf(second), 'touchmove', 235)
    await nextTick()
    // 第二个实例第 1 颗从 230 开始，235 在左半区，得到半星；第一个实例不受影响。
    expect(second.emitted('update:modelValue')).toEqual([[1.5]])
    expect(first.emitted('update:modelValue')).toHaveLength(1)
  })

  it('卸载后晚到测量不再提交，也不抛错', async () => {
    queryMode = 'delay'
    stubUni()
    const wrapper = mountRate({ modelValue: 1 })
    const root = rootOf(wrapper)

    fireTouch(root, 'touchstart', 5)
    wrapper.unmount()
    releaseQuery()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('空 touches 与无 uni 环境不更新、不抛错', async () => {
    vi.stubGlobal('uni', undefined)
    const wrapper = mountRate({ modelValue: 1 })
    const root = rootOf(wrapper)
    fireTouch(root, 'touchstart', 5)
    fireTouch(root, 'touchmove', 35)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()

    const empty = new Event('touchmove', { bubbles: true, cancelable: true })
    Object.assign(empty, { touches: [] })
    root.dispatchEvent(empty)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('readonly/disabled 时不测量也不因滑动更新', async () => {
    stubUni()
    const readonly = mountRate({ modelValue: 1, readonly: true })
    fireTouch(rootOf(readonly), 'touchstart', 5)
    fireTouch(rootOf(readonly), 'touchmove', 65)
    await nextTick()
    expect(readonly.emitted('update:modelValue')).toBeFalsy()

    const disabled = mountRate({ modelValue: 1, disabled: true })
    fireTouch(rootOf(disabled), 'touchstart', 5)
    fireTouch(rootOf(disabled), 'touchmove', 65)
    await nextTick()
    expect(disabled.emitted('update:modelValue')).toBeFalsy()
  })
})
