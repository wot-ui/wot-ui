import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdSegmented from '../uni_modules/wot-ui-x/components/wd-segmented/wd-segmented.vue'
import { createSegmentedMeasure, resolveSliderGeometry, type SegmentedRect } from '../uni_modules/wot-ui-x/components/wd-segmented/measure'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const tokens = resolveTheme()

function rect(width: number, left = 0): SegmentedRect {
  return { left, top: 0, width, height: 40 }
}

describe('Segmented 测量几何与请求生命周期（控制器契约）', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('按不同项目宽度求滑块宽度与前置宽度之和，隐藏/非法尺寸/越界不提交', () => {
    expect(resolveSliderGeometry([rect(80, 12), rect(120, 92), rect(100, 212)], 1)).toEqual({ width: 120, offset: 80 })
    expect(resolveSliderGeometry([rect(80), rect(120)], 0)).toEqual({ width: 80, offset: 0 })
    expect(resolveSliderGeometry([rect(0), rect(120)], 1)).toBeNull()
    expect(resolveSliderGeometry([rect(80), null, rect(100)], 2)).toBeNull()
    expect(resolveSliderGeometry([{ left: 0, top: NaN, width: 10, height: 10 }], 0)).toBeNull()
    expect(resolveSliderGeometry(null, 0)).toBeNull()
    expect(resolveSliderGeometry([rect(80)], 1)).toBeNull()
  })

  it('首次放置无动画，后续移动有动画；显式关闭动画与失败恢复不滑入', async () => {
    const commit = vi.fn()
    let visible = true
    const controller = createSegmentedMeasure((ids, done) => done(visible ? ids.map(() => rect(100)) : null), commit)

    await controller.update(['a', 'b'], 0)
    expect(commit).toHaveBeenLastCalledWith({ width: 100, offset: 0 }, false)

    await controller.update(['a', 'b'], 1)
    expect(commit).toHaveBeenLastCalledWith({ width: 100, offset: 100 }, true)

    await controller.update(['a', 'b'], 1, false)
    expect(commit).toHaveBeenLastCalledWith({ width: 100, offset: 100 }, false)

    visible = false
    await controller.update(['a', 'b'], 1)
    expect(commit).toHaveBeenLastCalledWith(null, false)

    visible = true
    await controller.update(['a', 'b'], 1)
    expect(commit).toHaveBeenLastCalledWith({ width: 100, offset: 100 }, false)
    controller.dispose()
  })

  it('零回调按超时提交 null，超时后晚到回调无效', async () => {
    vi.useFakeTimers()
    const commit = vi.fn()
    const controller = createSegmentedMeasure(() => {}, commit)
    const pending = controller.update(['a'], 0)

    await vi.advanceTimersByTimeAsync(500)
    await pending
    expect(commit).toHaveBeenLastCalledWith(null, false)
    expect(vi.getTimerCount()).toBe(0)
    controller.dispose()
  })

  it('新请求取消旧请求，旧回调不再提交', async () => {
    const callbacks: ((rects: (SegmentedRect | null)[]) => void)[] = []
    const commit = vi.fn()
    const controller = createSegmentedMeasure((_ids, done) => callbacks.push(done), commit)

    const first = controller.update(['a', 'b'], 0)
    const second = controller.update(['a', 'b'], 1)
    await first
    callbacks[0]([rect(999), rect(999)])
    expect(commit).not.toHaveBeenCalled()

    callbacks[1]([rect(80), rect(120)])
    await second
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenLastCalledWith({ width: 120, offset: 80 }, false)
    controller.dispose()
  })

  it('reset 清空几何并使在途回调失效，dispose 后不再提交', async () => {
    const callbacks: ((rects: (SegmentedRect | null)[]) => void)[] = []
    const commit = vi.fn()
    const controller = createSegmentedMeasure((_ids, done) => callbacks.push(done), commit)

    const pending = controller.update(['a'], 0)
    controller.reset()
    expect(commit).toHaveBeenLastCalledWith(null, false)
    callbacks[0]([rect(80)])
    await pending
    expect(commit).toHaveBeenCalledTimes(1)

    const disposed = controller.update(['a'], 0)
    controller.dispose()
    callbacks[1]([rect(80)])
    await disposed
    expect(commit).toHaveBeenCalledTimes(1)
  })
})

describe('Segmented 滑块样式（jsdom 控制器契约，不代表原生测量）', () => {
  const state = {
    widths: [80, 120, 100] as number[],
    mode: 'ok' as 'ok' | 'null' | 'throw' | 'never',
    pending: false,
    queries: 0,
    callbacks: [] as { done: (rects: (SegmentedRect | null)[]) => void }[]
  }

  function stubUni() {
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        state.queries++
        const indexes: number[] = []
        const query = {
          in() {
            return query
          },
          select(selector: string) {
            const matched = /-item-(\d+)$/.exec(selector)
            indexes.push(matched ? Number(matched[1]) : -1)
            return { boundingClientRect: () => query }
          },
          exec(callback: (value: unknown) => void) {
            if (state.mode === 'throw') throw new Error('query failed')
            if (state.mode === 'never') {
              state.callbacks.push({ done: callback })
              return
            }
            const value =
              state.mode === 'null'
                ? null
                : indexes.map((index) => (typeof state.widths[index] === 'number' ? rect(state.widths[index], index * 100) : null))
            if (state.pending) {
              state.callbacks.push({ done: callback })
              return
            }
            callback(value)
          }
        }
        return query
      }
    })
  }

  beforeEach(() => {
    vi.useFakeTimers()
    state.widths = [80, 120, 100]
    state.mode = 'ok'
    state.pending = false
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

  function mountSegmented(props: Record<string, unknown> = {}) {
    return mount(WdSegmented, { props: { value: 'a', options: ['a', 'b', 'c'], ...props } })
  }

  function sliderStyle(wrapper: ReturnType<typeof mountSegmented>) {
    return (wrapper.find('.wd-segmented__slider').element as HTMLElement).style
  }

  it('滑块宽度取当前项、偏移取前面宽度之和，top/left 为组件 padding', async () => {
    const wrapper = mountSegmented({ value: 'b' })
    await settle()
    const style = sliderStyle(wrapper)
    expect(style.width).toBe('120px')
    expect(style.transform).toBe('translateX(80px)')
    expect(style.top).toBe(tokens['padding-super-tight'])
    expect(style.left).toBe(tokens['padding-super-tight'])
    expect(style.transition).toBe('')
  })

  it('点击切换使用 0.2s 缓动，显式关闭动画与回到首项写 translateX(0px)', async () => {
    const wrapper = mountSegmented({ value: 'a' })
    await settle()
    expect(sliderStyle(wrapper).transition).toBe('')

    await wrapper.findAll('.wd-segmented__item')[1].trigger('click')
    await settle()
    expect(sliderStyle(wrapper).width).toBe('120px')
    expect(sliderStyle(wrapper).transition).toContain('0.2s cubic-bezier(0.645, 0.045, 0.355, 1)')

    await wrapper.vm.updateActiveStyle(false)
    await settle()
    expect(sliderStyle(wrapper).transition).toBe('')

    await wrapper.setProps({ value: 'c' })
    await settle()
    expect(sliderStyle(wrapper).transform).toBe('translateX(200px)')

    await wrapper.setProps({ value: 'a' })
    await settle()
    expect(sliderStyle(wrapper).transform).toBe('translateX(0px)')
    expect(sliderStyle(wrapper).transition).toContain('0.2s cubic-bezier')
  })

  it('outline 不发起查询也不渲染滑块，切回 card 重新测量', async () => {
    state.queries = 0
    const wrapper = mountSegmented({ theme: 'outline' })
    await settle()
    expect(wrapper.find('.wd-segmented__slider').exists()).toBe(false)
    expect(state.queries).toBe(0)

    await wrapper.setProps({ theme: 'card' })
    await settle()
    expect(wrapper.find('.wd-segmented__slider').exists()).toBe(true)
    expect(state.queries).toBeGreaterThan(0)
    expect(sliderStyle(wrapper).width).toBe('80px')
  })

  it('隐藏零尺寸不写非法样式，Popup after-enter 式显式重测后恢复', async () => {
    state.mode = 'null'
    const wrapper = mountSegmented()
    await settle()
    expect(sliderStyle(wrapper).width).toBe('')
    expect(sliderStyle(wrapper).transform).toBe('')
    expect(wrapper.find('.wd-segmented__slider').attributes('style') || '').not.toMatch(/NaN|undefined/)

    // 有界重试只尝试有限次数，不会无限轮询。
    await vi.advanceTimersByTimeAsync(200)
    await settle()
    expect(sliderStyle(wrapper).width).toBe('')

    state.mode = 'ok'
    await wrapper.vm.updateActiveStyle()
    await settle()
    expect(sliderStyle(wrapper).width).toBe('80px')
    expect(sliderStyle(wrapper).transform).toBe('translateX(0px)')
  })

  it('查询异常与零回调超时都不提交坐标，晚到结果不复活', async () => {
    state.mode = 'throw'
    const failed = mountSegmented()
    await settle()
    expect(sliderStyle(failed).width).toBe('')
    failed.unmount()

    state.mode = 'never'
    state.callbacks = []
    const wrapper = mountSegmented()
    await settle()
    expect(state.callbacks).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(500)
    await settle()
    expect(sliderStyle(wrapper).width).toBe('')

    state.callbacks[0].done([rect(80), rect(120), rect(100)])
    await settle()
    expect(sliderStyle(wrapper).width).toBe('')
  })

  it('前一查询晚到时只提交最新请求的样式', async () => {
    state.pending = true
    const wrapper = mountSegmented({ value: 'a' })
    await settle()
    expect(state.callbacks).toHaveLength(1)

    await wrapper.setProps({ value: 'c' })
    await settle()
    expect(state.callbacks).toHaveLength(2)

    state.callbacks[0].done([rect(999), rect(999), rect(999)])
    await settle()
    expect(sliderStyle(wrapper).width).toBe('')

    state.callbacks[1].done([rect(80, 0), rect(120, 80), rect(100, 200)])
    await settle()
    expect(sliderStyle(wrapper).width).toBe('100px')
    expect(sliderStyle(wrapper).transform).toBe('translateX(200px)')
  })

  it('查询中修改 options 时旧结果失效，新结果按当前值定位', async () => {
    state.pending = true
    const wrapper = mountSegmented({ value: 'b' })
    await settle()
    expect(state.callbacks).toHaveLength(1)

    await wrapper.setProps({ options: ['a', 'b'] })
    await settle()
    expect(state.callbacks).toHaveLength(2)

    state.callbacks[0].done([rect(999), rect(999), rect(999)])
    await settle()
    expect(sliderStyle(wrapper).width).toBe('')

    state.callbacks[1].done([rect(80, 0), rect(120, 80)])
    await settle()
    expect(sliderStyle(wrapper).width).toBe('120px')
    expect(sliderStyle(wrapper).transform).toBe('translateX(80px)')
  })

  it('查询中卸载取消超时，晚到回调不抛错也不提交', async () => {
    state.mode = 'never'
    const wrapper = mountSegmented()
    await settle()
    expect(state.callbacks).toHaveLength(1)

    wrapper.unmount()
    await settle()
    expect(vi.getTimerCount()).toBe(0)
    expect(() => state.callbacks[0].done([rect(80), rect(120), rect(100)])).not.toThrow()
    await settle()
  })
})
