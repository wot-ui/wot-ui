import { describe, expect, it } from 'vitest'
import {
  isValidAnchorRect,
  isValidIndexBarRect,
  normalizeScrollTop,
  resolveActiveIndex,
  resolveActiveSnapshotIndex,
  resolveAnchorOffsets,
  resolveAnchorPin,
  resolveNextOffsets,
  resolveScrollRequest,
  resolveSidebarIndex
} from '../uni_modules/wot-ui-x/components/wd-index-bar/geometry'

describe('IndexBar 几何：滚动内容坐标', () => {
  it('视口 top 换算成内容坐标时计入容器 top 与当前 scrollTop', () => {
    const viewport = { top: 50, height: 400 }
    expect(resolveAnchorOffsets(viewport, [{ top: 50, height: 30 }], 0)).toEqual([0])
    // 已滚动 40px 时，锚点视口 top 少了 40；加回 scrollTop 后仍是同一内容坐标。
    expect(resolveAnchorOffsets(viewport, [{ top: 10, height: 30 }], 40)).toEqual([0])
    expect(resolveAnchorOffsets({ top: 120, height: 400 }, [{ top: 220, height: 30 }], 80)).toEqual([180])
  })

  it('空列表、零高、NaN 与缺失矩形整体失败，不提交半份偏移', () => {
    expect(resolveAnchorOffsets({ top: 0, height: 400 }, [], 0)).toBeNull()
    expect(resolveAnchorOffsets({ top: 0, height: 0 }, [{ top: 0, height: 30 }], 0)).toBeNull()
    expect(resolveAnchorOffsets({ top: 0, height: 400 }, [{ top: 0, height: 0 }], 0)).toBeNull()
    expect(resolveAnchorOffsets({ top: 0, height: 400 }, [null], 0)).toBeNull()
    expect(
      resolveAnchorOffsets(
        { top: 0, height: 400 },
        [
          { top: 10, height: 20 },
          { top: Number.NaN, height: 20 }
        ],
        0
      )
    ).toBeNull()
  })

  it('矩形有效性允许省略宽度，但显式宽度必须为正', () => {
    expect(isValidIndexBarRect({ top: 0, height: 20 })).toBe(true)
    expect(isValidIndexBarRect({ top: 0, height: 20, width: 0 })).toBe(false)
    expect(isValidAnchorRect({ top: 0, height: 0 })).toBe(false)
  })

  it('scrollTop 统一裁剪为非负有限值', () => {
    expect(normalizeScrollTop(-10)).toBe(0)
    expect(normalizeScrollTop(Number.NaN)).toBe(0)
    expect(normalizeScrollTop(12.5)).toBe(12.5)
  })
})

describe('IndexBar 几何：侧栏触点', () => {
  it('按侧栏 top 与项高换算并 clamp 到首末项', () => {
    expect(resolveSidebarIndex(100, 100, 20, 5)).toBe(0)
    expect(resolveSidebarIndex(119, 100, 20, 5)).toBe(0)
    expect(resolveSidebarIndex(120, 100, 20, 5)).toBe(1)
    expect(resolveSidebarIndex(80, 100, 20, 5)).toBe(0)
    expect(resolveSidebarIndex(999, 100, 20, 5)).toBe(4)
  })

  it('空列表、零高度与缺失坐标返回 -1，不抛错', () => {
    expect(resolveSidebarIndex(100, 100, 20, 0)).toBe(-1)
    expect(resolveSidebarIndex(100, 100, 0, 5)).toBe(-1)
    expect(resolveSidebarIndex(null, 100, 20, 5)).toBe(-1)
    expect(resolveSidebarIndex(Number.NaN, 100, 20, 5)).toBe(-1)
  })
})

describe('IndexBar 几何：滚动反选', () => {
  it('取最后一个已到达顶部的锚点，向上滚动同样成立', () => {
    const offsets = [0, 100, 200]
    expect(resolveActiveIndex(offsets, 0)).toBe(0)
    expect(resolveActiveIndex(offsets, 99)).toBe(0)
    expect(resolveActiveIndex(offsets, 100)).toBe(1)
    expect(resolveActiveIndex(offsets, 250)).toBe(2)
    expect(resolveActiveIndex(offsets, -20)).toBe(0)
  })

  it('空偏移返回 -1', () => {
    expect(resolveActiveIndex([], 100)).toBe(-1)
    expect(resolveActiveIndex(undefined as unknown as number[], 100)).toBe(-1)
  })

  it('侧栏顺序与渲染位置不一致时按内容坐标反选', () => {
    // 微信动态重排：侧栏仍 A/B/C，但渲染位置是 C/B/A（offsets 200/100/0）。
    const offsets = [200, 100, 0]
    expect(resolveActiveSnapshotIndex(offsets, 0)).toBe(2)
    expect(resolveActiveSnapshotIndex(offsets, 50)).toBe(2)
    expect(resolveActiveSnapshotIndex(offsets, 150)).toBe(1)
    expect(resolveActiveSnapshotIndex(offsets, 250)).toBe(0)
    expect(resolveActiveSnapshotIndex(offsets, -10)).toBe(2)
  })

  it('下一个锚点按内容位置计算，不依赖侧栏数组顺序', () => {
    expect(resolveNextOffsets([0, 100, 200], 500)).toEqual([100, 200, 500])
    expect(resolveNextOffsets([200, 100, 0], 500)).toEqual([500, 200, 100])
  })
})

describe('IndexBar 几何：真实吸顶位移', () => {
  it('未到达顶部不位移；到达后固定在顶部', () => {
    expect(resolveAnchorPin(0, 30, 100, 500, 0)).toBe(0)
    expect(resolveAnchorPin(0, 30, 100, 500, 20)).toBe(20)
    expect(resolveAnchorPin(100, 30, 200, 500, 120)).toBe(20)
  })

  it('下一锚点接近时旧标题被本段底部推走，而不是覆盖下一段', () => {
    // 下一锚点 top=100、高 30：scrollTop=90 时旧标题 top 应为 -20，位移 70。
    const translate = resolveAnchorPin(0, 30, 100, 500, 90)
    const visualTop = 0 - 90 + translate
    expect(visualTop).toBe(-20)
    expect(visualTop + 30).toBe(10)
  })

  it('最后一段以内容高度为边界，非法数值不位移', () => {
    expect(resolveAnchorPin(200, 30, 999, 300, 270)).toBe(70)
    expect(resolveAnchorPin(200, 30, 999, 300, 10)).toBe(0)
    expect(resolveAnchorPin(Number.NaN, 30, 100, 300, 10)).toBe(0)
    expect(resolveAnchorPin(0, 0, 100, 300, 10)).toBe(0)
  })
})

describe('IndexBar 几何：重复滚动目标', () => {
  it('目标变化时直接写入；目标相同先退一格再写回', () => {
    expect(resolveScrollRequest(0, 100)).toEqual({ first: 100, second: null })
    expect(resolveScrollRequest(100, 100)).toEqual({ first: 99, second: 100 })
    expect(resolveScrollRequest(0, 0)).toEqual({ first: 1, second: 0 })
  })

  it('目标裁剪为非负整数，非法值回落 0', () => {
    expect(resolveScrollRequest(10, -5)).toEqual({ first: 0, second: null })
    expect(resolveScrollRequest(10, Number.NaN)).toEqual({ first: 0, second: null })
    expect(resolveScrollRequest(10, 12.6)).toEqual({ first: 13, second: null })
  })
})
