import { afterEach, describe, expect, it, vi } from 'vitest'
import { createLineAlignmentCheck } from '../uni_modules/wot-ui-x/components/wd-tabs/line-alignment'
import { createIndicatorController, resolveIndicatorLayout, type IndicatorLayout } from '../uni_modules/wot-ui-x/components/wd-tabs/indicator'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const layout: IndicatorLayout = { center: 60, offsetY: 0, itemWidth: 80, textWidth: 40 }
describe('Tabs 指示线测量契约（不代表原生动画渲染）', () => {
  it('同批相对坐标支持第二行导航，不累计宽度误差；隐藏/非法尺寸不提交', () => {
    expect(
      resolveIndicatorLayout([
        { left: 30, top: 100, width: 300, height: 80 },
        { left: 70, top: 100, width: 80, height: 40 },
        { left: 90, top: 110, width: 40, height: 20 }
      ])
    ).toEqual({ center: 80, offsetY: -40, itemWidth: 80, textWidth: 40 })
    expect(resolveIndicatorLayout([{ left: 0, top: 0, width: 0, height: 0 }, null])).toBeNull()
    expect(resolveIndicatorLayout([null, null])).toBeNull()
  })
  it('首次无动画，后续移动有动画；显式关闭和失败恢复不滑入', async () => {
    const commit = vi.fn()
    let result: IndicatorLayout | null = layout
    const controller = createIndicatorController((_id, done) => done(result), commit)
    await controller.update('A')
    expect(commit).toHaveBeenLastCalledWith(layout, false)
    await controller.update('B')
    expect(commit).toHaveBeenLastCalledWith(layout, true)
    await controller.update('C', false)
    expect(commit).toHaveBeenLastCalledWith(layout, false)
    result = null
    await controller.update('C')
    expect(commit).toHaveBeenLastCalledWith(null, false)
    result = layout
    await controller.update('C')
    expect(commit).toHaveBeenLastCalledWith(layout, false)
    controller.dispose()
  })
  it('显式定位缺少视口或没有回调时仅重试一次，保留指示线并释放等待者', async () => {
    vi.useFakeTimers()
    const callbacks: ((value: IndicatorLayout | null) => void)[] = []
    const commit = vi.fn()
    const controller = createIndicatorController((_id, done) => callbacks.push(done), commit)
    const initial = controller.update('A')
    callbacks[0](layout)
    await initial
    const locate = controller.update('B', true, true)
    callbacks[1](layout) // 标题已测出，滚动容器尚无尺寸。
    await vi.advanceTimersByTimeAsync(500)
    expect(callbacks).toHaveLength(3)
    await vi.advanceTimersByTimeAsync(500)
    await locate
    const late = { ...layout, scroll: { current: 0, target: 100 } }
    callbacks[1](late)
    callbacks[2](late)
    expect(commit.mock.calls).toEqual([[layout, false]])
    expect(vi.getTimerCount()).toBe(0)
    const again = controller.update('B', true, true)
    callbacks[3](late)
    await again
    expect(commit).toHaveBeenLastCalledWith(late, true)
  })

  it('零回调超时隐藏，卸载取消超时与旧回调', async () => {
    vi.useFakeTimers()
    const callbacks: ((value: IndicatorLayout | null) => void)[] = []
    const commit = vi.fn()
    const controller = createIndicatorController((_id, done) => callbacks.push(done), commit)
    const pending = controller.update('A')
    await vi.advanceTimersByTimeAsync(500)
    await pending
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenLastCalledWith(null, false)
    callbacks[0](layout)
    expect(commit).toHaveBeenCalledTimes(1)
    const later = controller.update('B')
    controller.dispose()
    await later
    callbacks[1](layout)
    controller.reset()
    await controller.update('C')
    expect(commit).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Tabs 原生终态核对', () => {
  it('忽略取消和过期的原生回读；同一目标最多补正一次', async () => {
    vi.useFakeTimers()
    const reads: ((rects: { left: number; width: number }[]) => void)[] = []
    const query = { in: () => query, select: () => query, boundingClientRect: () => query, exec: (done: (typeof reads)[number]) => reads.push(done) }
    vi.stubGlobal('uni', { createSelectorQuery: () => query })
    const alignment = createLineAlignmentCheck({})
    const restore = vi.fn()
    // 视口已移动 200px，标题中心 100px，线框中心 90px。
    const rects = [
      { left: -200, width: 600 },
      { left: 80, width: 40 },
      { left: 78, width: 24 }
    ]
    alignment.check('A', 120, 1, 300, restore)
    await vi.advanceTimersByTimeAsync(400)
    alignment.check('B', 300, 2, 300, restore)
    reads[0](rects)
    expect(restore).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(400)
    reads[1](rects)
    expect(restore.mock.calls).toEqual([[300]])
    alignment.check('B', 300, 2, 0, restore)
    await vi.advanceTimersByTimeAsync(400)
    expect(reads).toHaveLength(2)
    alignment.check('C', 480, 3, 0, restore)
    await vi.advanceTimersByTimeAsync(100)
    alignment.cancel()
    reads[2](rects)
    expect(restore).toHaveBeenCalledTimes(1)
  })
})
