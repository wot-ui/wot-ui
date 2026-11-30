import { describe, expect, it } from 'vitest'
import { easeProgress, nativeFrame } from '../uni_modules/wot-ui-x/components/wd-transition/animation-frame'

describe('原生 Transition 帧值契约', () => {
  it('缓动在两端钳制，区间内连续单调，半程符合 CSS ease 的参考值', () => {
    expect(easeProgress(-1)).toBe(0)
    expect(easeProgress(0)).toBe(0)
    expect(easeProgress(1)).toBe(1)
    expect(easeProgress(2)).toBe(1)
    expect(easeProgress(0.5)).toBeCloseTo(0.8024, 3)
    const samples = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map(easeProgress)
    expect(samples).toEqual([...samples].sort((a, b) => a - b))
  })
  it('滑入保持不透明，淡入移动同时渐显；结束时回到原点', () => {
    expect(nativeFrame('slide-up', 0)).toBe('opacity:1;transform:translateY(100%);')
    expect(nativeFrame('slide-down', 1)).toBe('opacity:1;transform:translateY(0%);')
    expect(nativeFrame('fade-left', 0.5)).toBe('opacity:0.5;transform:translateX(-50%);')
    expect(nativeFrame('fade-right', 1)).toBe('opacity:1;transform:translateX(0%);')
    expect(nativeFrame('fade', 1)).toBe('opacity:1;transform:translateX(0%);')
  })
  it('两种缩放的初始大小不同，结束时均恢复一倍', () => {
    expect(nativeFrame('zoom-in', 0)).toBe('opacity:0;transform:scale(0.8);')
    expect(nativeFrame('zoom-out', 0)).toBe('opacity:0;transform:scale(1.2);')
    expect(nativeFrame('zoom-in', 1)).toBe('opacity:1;transform:scale(1);')
  })
})
