import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSelectPickerMeasure, getSelectScrollTop, type SelectPickerRects } from '../uni_modules/wot-ui-x/components/wd-select-picker/measure'

const below: SelectPickerRects = [
  { top: 100, height: 200 },
  { top: 100, height: 800 },
  { top: 600, height: 40 }
]
const ids = ['#viewport', '#content', '#selected']
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('SelectPicker 测量计算与请求取消', () => {
  it('完全不可见时采用旧偏移计算，部分可见不跳动', () => {
    expect(getSelectScrollTop(below)).toBe(400)
    expect(getSelectScrollTop([below[0], below[1], { top: 290, height: 40 }])).toBeNull()
    expect(getSelectScrollTop([below[0], { top: -200, height: 800 }, { top: -100, height: 40 }])).toBe(0)
  })
  it.each([null, [null, below[1], below[2]], [{ top: 100, height: 0 }, below[1], below[2]], [below[0], below[1], { top: NaN, height: 1 }]])(
    '无效或隐藏布局 %j 不提交',
    (rects) => {
      expect(getSelectScrollTop(rects as SelectPickerRects | null)).toBeNull()
    }
  )
  it('等待布局再查询，重复 callback 只结算一次', async () => {
    let done!: (rects: SelectPickerRects | null) => void
    const commit = vi.fn()
    const read = vi.fn((selectors, callback) => {
      expect(selectors).toEqual(ids)
      done = callback
    })
    const measure = createSelectPickerMeasure(read, commit)
    measure.request(ids)
    await vi.advanceTimersByTimeAsync(66)
    expect(read).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    done(below)
    done(below)
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenCalledWith(400)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('后发请求覆盖前发请求；关闭 cancel 丢弃回调', async () => {
    const callbacks: Array<(rects: SelectPickerRects | null) => void> = []
    const commit = vi.fn()
    const measure = createSelectPickerMeasure((_, done) => callbacks.push(done), commit)
    measure.request(ids)
    await vi.advanceTimersByTimeAsync(67)
    measure.request(ids)
    await vi.advanceTimersByTimeAsync(67)
    callbacks[0](below)
    expect(commit).not.toHaveBeenCalled()
    measure.cancel()
    callbacks[1](below)
    expect(commit).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('超时不提交晚到结果；卸载可取消尚未开始的查询', async () => {
    let done!: (rects: SelectPickerRects | null) => void
    const commit = vi.fn()
    const read = vi.fn((_, callback) => {
      done = callback
    })
    const measure = createSelectPickerMeasure(read, commit)
    measure.request(ids)
    await vi.advanceTimersByTimeAsync(600)
    done(below)
    expect(commit).not.toHaveBeenCalled()
    measure.request(ids)
    measure.dispose()
    measure.request(ids)
    await vi.runAllTimersAsync()
    expect(read).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('扩展查询等待可接收一秒后结果，并继续取消旧请求和超时结果', async () => {
    const callbacks: Array<(rects: SelectPickerRects | null) => void> = []
    const commit = vi.fn()
    const measure = createSelectPickerMeasure((_, done) => callbacks.push(done), commit, 5000)
    measure.request(ids)
    await vi.advanceTimersByTimeAsync(1067)
    callbacks[0](below)
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenLastCalledWith(400)
    measure.request(ids)
    await vi.advanceTimersByTimeAsync(1067)
    measure.cancel()
    callbacks[1](below)
    expect(commit).toHaveBeenCalledTimes(1)
    measure.request(ids)
    await vi.advanceTimersByTimeAsync(5067)
    callbacks[2](below)
    expect(commit).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('查询抛错时结束等待，不制造滚动位置', async () => {
    const commit = vi.fn()
    const measure = createSelectPickerMeasure(() => {
      throw Error('unavailable')
    }, commit)
    measure.request(ids)
    await vi.runAllTimersAsync()
    expect(commit).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
})
