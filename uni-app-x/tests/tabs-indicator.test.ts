import { afterEach, describe, expect, it, vi } from 'vitest'
import { createIndicatorController, resolveIndicatorLayout, type IndicatorLayout } from '../uni_modules/wot-ui-x/components/wd-tabs/indicator'

afterEach(() => {
  vi.useRealTimers()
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
