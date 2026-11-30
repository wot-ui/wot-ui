import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdSlider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'

enableAutoUnmount(afterEach)

interface TestRect {
  left: number
  top: number
  width: number
  height: number
}

let currentRect: TestRect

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
          callback([currentRect])
        }
      }
      return query
    }
  })
}

beforeEach(() => {
  currentRect = { left: 0, top: 0, width: 200, height: 40 }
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

function dots(wrapper: ReturnType<typeof mountSlider>) {
  return wrapper.findAll('.wd-slider__dot')
}

describe('Slider 触摸手势（jsdom 事件契约，不证明原生手势）', () => {
  it('有效 dragstart/move/end 次序与载荷，结束时只发一次 change', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    await dot.trigger('touchmove', touch(160))
    await dot.trigger('touchend')
    await settle()

    expect(wrapper.emitted('dragstart')).toEqual([[{ value: 30 }]])
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: 55 }], [{ value: 60 }]])
    expect(wrapper.emitted('dragend')).toEqual([[{ value: 60 }]])
    expect(wrapper.emitted('change')).toEqual([[60]])
    // update:modelValue 由 watcher 异步发出；每次 move 的 trigger 会 flush 一次，因此能看到中间值。
    expect(wrapper.emitted('update:modelValue')).toEqual([[55], [60]])
  })

  it('垂直方向向下递增，向上递减', async () => {
    currentRect = { left: 0, top: 0, width: 40, height: 200 }
    const wrapper = mountSlider({ modelValue: 30, vertical: true })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart', touch(10, 100))
    await dot.trigger('touchmove', touch(10, 150))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: 55 }]])

    await dot.trigger('touchmove', touch(10, 50))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: 55 }], [{ value: 5 }]])
    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[5]])
  })

  it('范围两端拖动跨越时不跳跃，排序后仍为合法区间', async () => {
    const wrapper = mountSlider({ modelValue: [20, 60], range: true })
    await settle()
    const [leftDot, rightDot] = dots(wrapper)

    await leftDot.trigger('touchstart', touch(40))
    await leftDot.trigger('touchmove', touch(160))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: [60, 80] }]])
    await leftDot.trigger('touchmove', touch(180))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: [60, 80] }], [{ value: [60, 90] }]])
    await leftDot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[[60, 90]]])

    await rightDot.trigger('touchstart', touch(120))
    await rightDot.trigger('touchmove', touch(20))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: [60, 80] }], [{ value: [60, 90] }], [{ value: [40, 60] }]])
    await rightDot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[[60, 90]], [[40, 60]]])
  })

  it('范围拖到边界外只截断，不产生负数或超过 max', async () => {
    const wrapper = mountSlider({ modelValue: [20, 60], range: true })
    await settle()
    const leftDot = dots(wrapper)[0]

    await leftDot.trigger('touchstart', touch(40))
    await leftDot.trigger('touchmove', touch(-200))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: [0, 60] }]])
    await leftDot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[[0, 60]]])
  })

  it('轨道点击距离相等时选择左端，并回发 change', async () => {
    const wrapper = mountSlider({ modelValue: [20, 60], range: true })
    await settle()
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 80 })
    await settle()
    expect(wrapper.emitted('change')).toEqual([[[40, 60]]])
  })

  it('手势后的合成 click 只吞一次，时间窗外的普通点击恢复生效', async () => {
    vi.useFakeTimers()
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[55]])

    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 60 })
    await settle()
    expect(wrapper.emitted('change')).toEqual([[55]])

    vi.advanceTimersByTime(401)
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 60 })
    await settle()
    expect(wrapper.emitted('change')).toEqual([[55], [30]])
  })

  it('上一手势结束后立即触摸轨道是独立点击，不被防重窗口吞掉', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]
    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    await dot.trigger('touchend')
    const bar = wrapper.find('.wd-slider__bar')
    await bar.trigger('touchstart', touch(60))
    await bar.trigger('click', { clientX: 60 })
    await settle()
    expect(wrapper.emitted('change')).toEqual([[55], [30]])
  })

  it('没有触摸手势的普通点击正常改变值，不被吞掉', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 120 })
    await settle()
    expect(wrapper.emitted('change')).toEqual([[60]])
  })

  it('touchcancel 按有效手势收尾一次，重复 touchend 不再发事件', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(140))
    await dot.trigger('touchcancel')
    expect(wrapper.emitted('dragend')).toEqual([[{ value: 50 }]])
    expect(wrapper.emitted('change')).toEqual([[50]])

    await dot.trigger('touchend')
    await dot.trigger('touchcancel')
    expect(wrapper.emitted('dragend')).toHaveLength(1)
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('未开始或重复 touchstart 不产生重复 dragstart', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchend')
    expect(wrapper.emitted('dragstart')).toBeUndefined()

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchstart', touch(120))
    expect(wrapper.emitted('dragstart')).toEqual([[{ value: 30 }]])
  })

  it('缺少触摸点时不开手势，零尺寸时不做除法也不伪造拖动', async () => {
    currentRect = { left: 0, top: 0, width: 0, height: 40 }
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart')
    expect(wrapper.emitted('dragstart')).toBeUndefined()

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(150))
    await dot.trigger('touchend')
    expect(wrapper.emitted('dragstart')).toBeUndefined()
    expect(wrapper.emitted('dragmove')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.find('.wd-slider__bar').attributes('style') || '').not.toMatch(/NaN|Infinity/)
  })

  it('拖动中被禁用会静默中断，不再补发 dragend/change', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(140))
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: 50 }]])

    await wrapper.setProps({ disabled: true })
    await dot.trigger('touchmove', touch(160))
    await dot.trigger('touchend')
    expect(wrapper.emitted('dragmove')).toHaveLength(1)
    expect(wrapper.emitted('dragend')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()

    await wrapper.setProps({ disabled: false })
    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(120))
    await dot.trigger('touchend')
    // 中断前的 dragmove 已把内部值留在 50，新手势从 50 起算。
    expect(wrapper.emitted('change')).toEqual([[60]])
  })

  it('拖动中卸载不再发事件，也不保留测量回调', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(140))
    wrapper.unmount()
    expect(wrapper.emitted('dragend')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('拖动中外部 model 变化延迟到手势结束再采用', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    const dot = dots(wrapper)[0]

    await dot.trigger('touchstart', touch(100))
    await dot.trigger('touchmove', touch(140))
    await wrapper.setProps({ modelValue: 90 })
    expect(wrapper.emitted('dragmove')).toEqual([[{ value: 50 }]])

    await dot.trigger('touchend')
    expect(wrapper.emitted('change')).toEqual([[50]])
    // 手势结束后采用手势期间收到的外部值。
    expect(wrapper.emitted('update:modelValue')).toEqual([[50], [90]])
  })
})
