import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdSlider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'
import { createSliderMeasure, isValidSliderRect, resolveSliderTrack, type SliderRect } from '../uni_modules/wot-ui-x/components/wd-slider/measure'

enableAutoUnmount(afterEach)

interface TestRect extends SliderRect {}

type QueryMode = 'sync' | 'manual' | 'throw'

let currentRect: TestRect
let queryMode: QueryMode
let pendingQueries: Array<(rects: unknown) => void>

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      const query = {
        in() {
          return query
        },
        select() {
          return { boundingClientRect: () => query }
        },
        exec(callback: (rects: unknown) => void) {
          if (queryMode === 'throw') throw new Error('query failed')
          if (queryMode === 'manual') {
            pendingQueries.push(callback)
            return
          }
          callback([currentRect])
        }
      }
      return query
    }
  })
}

beforeEach(() => {
  currentRect = { left: 0, top: 0, width: 200, height: 40 }
  queryMode = 'sync'
  pendingQueries = []
  stubUni()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 8) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function mountSlider(props: Record<string, unknown> = {}) {
  return mount(WdSlider, { props })
}

function touch(clientX: number, clientY = 20) {
  return { touches: [{ clientX, clientY }] }
}

function release(index: number, rect: TestRect) {
  pendingQueries[index]?.([rect])
}

describe('Slider 矩形解析（纯逻辑）', () => {
  it('拒绝零宽高、非有限字段与空值', () => {
    expect(isValidSliderRect({ left: 0, top: 0, width: 200, height: 40 })).toBe(true)
    expect(isValidSliderRect({ left: 0, top: 0, width: 0, height: 40 })).toBe(false)
    expect(isValidSliderRect({ left: 0, top: 0, width: 200, height: 0 })).toBe(false)
    expect(isValidSliderRect({ left: Number.NaN, top: 0, width: 200, height: 40 })).toBe(false)
    expect(isValidSliderRect({ left: 0, top: 0, width: Number.POSITIVE_INFINITY, height: 40 })).toBe(false)
    expect(isValidSliderRect(null)).toBe(false)
    expect(isValidSliderRect(undefined)).toBe(false)
  })

  it('水平取 left/width，垂直取 top/height，无效矩形返回 null', () => {
    const rect = { left: 12, top: 30, width: 200, height: 40 }
    expect(resolveSliderTrack(rect, false)).toEqual({ start: 12, size: 200 })
    expect(resolveSliderTrack(rect, true)).toEqual({ start: 30, size: 40 })
    expect(resolveSliderTrack({ ...rect, width: 0 }, false)).toBeNull()
    expect(resolveSliderTrack({ ...rect, height: Number.NaN }, true)).toBeNull()
    expect(resolveSliderTrack(null, false)).toBeNull()
  })

  it('控制器超时解析 null，超时后的晚到回调不再生效', async () => {
    vi.useFakeTimers()
    let done: ((rect: SliderRect | null) => void) | undefined
    const controller = createSliderMeasure((callback) => {
      done = callback
    })
    const pending = controller.measure()
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeNull()
    done?.({ left: 0, top: 0, width: 200, height: 40 })
    expect(vi.getTimerCount()).toBe(0)
    controller.dispose()
  })

  it('新请求取消旧请求，旧回调不再解析为有效结果', async () => {
    const callbacks: Array<(rect: SliderRect | null) => void> = []
    const controller = createSliderMeasure((callback) => callbacks.push(callback))
    const first = controller.measure()
    const second = controller.measure()

    callbacks[0]({ left: 0, top: 0, width: 999, height: 40 })
    await expect(first).resolves.toBeNull()

    callbacks[1]({ left: 0, top: 0, width: 200, height: 40 })
    await expect(second).resolves.toEqual({ left: 0, top: 0, width: 200, height: 40 })
    controller.dispose()
  })

  it('dispose 后不再解析，查询抛错解析 null', async () => {
    const callbacks: Array<(rect: SliderRect | null) => void> = []
    const controller = createSliderMeasure((callback) => callbacks.push(callback))
    const pending = controller.measure()
    controller.dispose()
    callbacks[0]({ left: 0, top: 0, width: 200, height: 40 })
    await expect(pending).resolves.toBeNull()
    await expect(controller.measure()).resolves.toBeNull()

    const throwing = createSliderMeasure(() => {
      throw new Error('query failed')
    })
    await expect(throwing.measure()).resolves.toBeNull()
  })
})

describe('Slider 测量生命周期（jsdom 控制器契约，不代表原生测量）', () => {
  it('初始 0 尺寸不拖动；晚到测量只提供后续手势的尺寸', async () => {
    queryMode = 'manual'
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    expect(pendingQueries).toHaveLength(1)

    const dot = wrapper.find('.wd-slider__dot')
    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    expect(wrapper.emitted('dragmove')).toBeUndefined()
    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toBeUndefined()

    currentRect = { left: 0, top: 0, width: 200, height: 40 }
    release(pendingQueries.length - 1, currentRect)
    await settle()

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[55]])
  })

  it('测量超时后保持 0 尺寸，迟到结果不复活', async () => {
    vi.useFakeTimers()
    queryMode = 'manual'
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    expect(pendingQueries).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(500)
    await settle()
    release(0, { left: 0, top: 0, width: 200, height: 40 })
    await settle()

    const dot = wrapper.find('.wd-slider__dot')
    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    expect(wrapper.emitted('dragmove')).toBeUndefined()
    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('查询异常不抛出，随后 initSlider 可恢复', async () => {
    queryMode = 'throw'
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    expect(wrapper.find('.wd-slider__bar').attributes('style') || '').not.toMatch(/NaN|Infinity/)

    queryMode = 'sync'
    currentRect = { left: 0, top: 0, width: 200, height: 40 }
    ;(wrapper.vm as unknown as { initSlider: () => void }).initSlider()
    await settle()

    const dot = wrapper.find('.wd-slider__dot')
    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: 55 }]])
  })

  it('拖动使用开始时尺寸，期间重测不会改变同一位移的值', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = wrapper.find('.wd-slider__dot')
    await dot.trigger('touchstart', touch(60))
    currentRect = { ...currentRect, width: 400 }
    ;(wrapper.vm as unknown as { initSlider: () => void }).initSlider()
    await settle()
    await dot.trigger('touchmove', touch(110))
    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[55]])
  })

  it('点击查询期间禁用后恢复，旧结果仍不得提交', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    queryMode = 'manual'
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 160 })
    await wrapper.setProps({ disabled: true })
    await wrapper.setProps({ disabled: false })
    release(0, currentRect)
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('点击查询未返回就开始拖动，旧点击不得覆盖手势值', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    queryMode = 'manual'
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 160 })
    const dot = wrapper.find('.wd-slider__dot')
    await dot.trigger('touchstart', touch(60))
    await dot.trigger('touchmove', touch(80))
    release(0, currentRect)
    await settle()
    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[40]])
  })

  it('点击用同一次测量的起点与长度，不使用旧缓存', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()

    // 轨道移动且变窄：同一矩形里 left=50、width=100。
    currentRect = { left: 50, top: 0, width: 100, height: 40 }
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 75 })
    await settle()
    // (75 - 50) / 100 = 25%，若错误复用旧缓存（left=0/width=200）会得到 37.5%。
    expect(wrapper.emitted('change')).toEqual([[25]])
  })

  it('点击测量超时或零尺寸时不更新、不发 change', async () => {
    vi.useFakeTimers()
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()

    queryMode = 'manual'
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 120 })
    await settle()
    expect(pendingQueries).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(500)
    await settle()
    release(0, { left: 0, top: 0, width: 200, height: 40 })
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()

    queryMode = 'sync'
    currentRect = { left: 0, top: 0, width: 0, height: 0 }
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 120 })
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('测量中卸载会取消定时器，晚到回调不抛错也不提交', async () => {
    vi.useFakeTimers()
    queryMode = 'manual'
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    expect(pendingQueries).toHaveLength(1)

    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    expect(() => release(0, { left: 0, top: 0, width: 200, height: 40 })).not.toThrow()
    await settle()
  })
})
