import { describe, expect, it } from 'vitest'
import { readPixelHeight, resolveFixedWindow } from '../uni_modules/wot-ui-x/common/fixed-window'

describe('固定行高窗口边界', () => {
  it('万项列表节点有界，连续滚动/末尾/数据缩短不漏可见项', () => {
    for (const top of [0, 1, 47, 4800, 479999, 999999]) {
      const range = resolveFixedWindow(10000, top, 350, 48)
      expect(range.end - range.start).toBeLessThanOrEqual(13)
      expect(range.before + (range.end - range.start) * 48 + range.after).toBe(480000)
    }
    expect(resolveFixedWindow(2, 4800, 350, 48)).toMatchObject({ start: 0, end: 2, before: 0, after: 0 })
    expect(resolveFixedWindow(0, 4800, 350, 48)).toMatchObject({ start: 0, end: 0, before: 0, after: 0 })
  })
  it('关闭或无效尺寸回退完整列表，百分比和rpx不误作像素', () => {
    for (const height of [0, -1, NaN, Infinity]) expect(resolveFixedWindow(100, 0, height, 48).virtual).toBe(false)
    expect(resolveFixedWindow(100, 0, 350, 48, false).end).toBe(100)
    expect(readPixelHeight('350px')).toBe(350)
    expect(readPixelHeight('40%')).toBeNaN()
    expect(readPixelHeight('400rpx')).toBeNaN()
  })
})
