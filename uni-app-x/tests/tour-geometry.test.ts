import { describe, expect, it } from 'vitest'
import {
  clampTourPopover,
  createTourMaskBlocks,
  createTourPopoverTransform,
  createTourPopoverWrapperStyle,
  expandTourRect,
  isTourRectInTop,
  resolveTourPlacement,
  resolveTourScroll,
  tourStyleObjectToString,
  type TourRect
} from '../uni_modules/wot-ui-x/components/wd-tour/geometry'

const viewport = { width: 375, height: 800 }
const rect: TourRect = { top: 200, left: 100, width: 160, height: 80 }

describe('Tour 几何：高亮开孔与真实遮罩分块', () => {
  it('开孔按内边距向四周外扩，支持显式 0 与负值', () => {
    expect(expandTourRect(rect, 8)).toEqual({ top: 192, left: 92, width: 176, height: 96 })
    expect(expandTourRect(rect, 0)).toEqual(rect)
    expect(expandTourRect(rect, -4)).toEqual({ top: 204, left: 104, width: 152, height: 72 })
    expect(expandTourRect(rect, Number.NaN)).toEqual(rect)
  })

  it('元素中心判定沿用旧版视口中线，不硬编码导航高度', () => {
    expect(isTourRectInTop({ top: 100, left: 0, width: 10, height: 100 }, viewport)).toBe(true)
    expect(isTourRectInTop({ top: 500, left: 0, width: 10, height: 100 }, viewport)).toBe(false)
    expect(isTourRectInTop({ top: 300, left: 0, width: 10, height: 200 }, viewport)).toBe(false)
    expect(isTourRectInTop({ top: 300, left: 0, width: 10, height: 199 }, viewport)).toBe(true)
  })

  it('四块遮罩围出开孔，目标区域没有被实心分块覆盖', () => {
    const hole = expandTourRect(rect, 8)
    const blocks = createTourMaskBlocks(hole, viewport)
    expect(blocks.map((block) => block.key)).toEqual(['top', 'bottom', 'left', 'right'])
    expect(blocks[0].style).toBe('top:0px;left:0px;width:375px;height:192px;')
    expect(blocks[1].style).toBe('top:288px;left:0px;width:375px;height:512px;')
    expect(blocks[2].style).toBe('top:192px;left:0px;width:92px;height:96px;')
    expect(blocks[3].style).toBe('top:192px;left:268px;width:107px;height:96px;')
    // 左/右分块只覆盖开孔高度，不与开孔重叠。
    expect(blocks[2].style).not.toContain('height:800px')
  })

  it('开孔超出视口时夹紧，不产生负宽高', () => {
    const blocks = createTourMaskBlocks({ top: -40, left: -30, width: 500, height: 1000 }, viewport)
    expect(blocks[0].style).toBe('top:0px;left:0px;width:375px;height:0px;')
    expect(blocks[1].style).toBe('top:800px;left:0px;width:375px;height:0px;')
    expect(blocks[2].style).toBe('top:0px;left:0px;width:0px;height:800px;')
    expect(blocks[3].style).toBe('top:0px;left:375px;width:0px;height:800px;')
  })

  it('尚未测量时开孔为零尺寸，遮罩覆盖整屏', () => {
    const blocks = createTourMaskBlocks({ top: 0, left: 0, width: 0, height: 0 }, viewport)
    expect(blocks[1].style).toBe('top:0px;left:0px;width:375px;height:800px;')
  })
})

describe('Tour 几何：四向定位与 auto 防溢出', () => {
  const hole: TourRect = { top: 300, left: 100, width: 160, height: 80 }

  it('显式方位原样保留', () => {
    for (const placement of ['top', 'bottom', 'left', 'right'] as const) {
      expect(resolveTourPlacement(placement, true, hole, viewport, 20, null)).toBe(placement)
    }
  })

  it('auto 未测量时沿用旧版上下判定', () => {
    expect(resolveTourPlacement('auto', true, hole, viewport, 20, null)).toBe('bottom')
    expect(resolveTourPlacement('auto', false, hole, viewport, 20, null)).toBe('top')
    expect(resolveTourPlacement(undefined, true, hole, viewport, 20, null)).toBe('bottom')
  })

  it('auto 在偏好方向放不下时翻到另一侧', () => {
    const nearBottom: TourRect = { top: 700, left: 20, width: 300, height: 60 }
    expect(resolveTourPlacement('auto', true, nearBottom, viewport, 20, { width: 240, height: 120 })).toBe('top')
    const nearTop: TourRect = { top: 10, left: 20, width: 300, height: 40 }
    expect(resolveTourPlacement('auto', false, nearTop, viewport, 20, { width: 240, height: 120 })).toBe('bottom')
  })

  it('上下都放不下时选择空间更大的横向方位；都放不下取空间比更大的一侧', () => {
    const middle: TourRect = { top: 350, left: 100, width: 100, height: 100 }
    expect(resolveTourPlacement('auto', true, middle, viewport, 20, { width: 120, height: 400 })).toBe('right')
    const center: TourRect = { top: 300, left: 150, width: 75, height: 200 }
    expect(resolveTourPlacement('auto', true, center, viewport, 20, { width: 300, height: 300 })).toBe('bottom')
  })

  it('上下方位水平居中，左右方位在开孔高度内垂直居中', () => {
    expect(createTourPopoverWrapperStyle('bottom', hole, viewport, 20)).toContain('top:400px')
    expect(createTourPopoverWrapperStyle('bottom', hole, viewport, 20)).toContain('justify-content:center')
    expect(createTourPopoverWrapperStyle('top', hole, viewport, 20)).toContain('bottom:520px')
    expect(createTourPopoverWrapperStyle('left', hole, viewport, 20)).toContain('right:295px')
    expect(createTourPopoverWrapperStyle('left', hole, viewport, 20)).toContain('height:80px')
    expect(createTourPopoverWrapperStyle('right', hole, viewport, 20)).toContain('left:280px')
    expect(createTourPopoverWrapperStyle('right', hole, viewport, 20)).toContain('justify-content:flex-start')
  })

  it('夹紧位移把提示框推回视口，位移样式不外泄方向', () => {
    expect(clampTourPopover({ top: 100, left: 100, width: 200, height: 100 }, viewport)).toEqual({ x: 0, y: 0 })
    expect(clampTourPopover({ top: -30, left: -10, width: 200, height: 100 }, viewport)).toEqual({ x: 10, y: 30 })
    expect(clampTourPopover({ top: 760, left: 300, width: 200, height: 100 }, viewport)).toEqual({ x: -125, y: -60 })
    expect(createTourPopoverTransform({ x: 10, y: -30 })).toBe('transform:translate(10px,-30px);')
  })
})

describe('Tour 几何：页面滚动契约', () => {
  it('元素在安全区内不滚动', () => {
    expect(
      resolveTourScroll({ top: 200, left: 0, width: 100, height: 100 }, viewport, { padding: 8, bottomSafetyOffset: 100, topOffset: 0 })
    ).toBeNull()
  })

  it('顶部被遮挡时向上滚动，目标顶部为 topSafetyOffset + padding', () => {
    const target = resolveTourScroll({ top: 40, left: 0, width: 100, height: 100 }, viewport, {
      padding: 8,
      bottomSafetyOffset: 100,
      topOffset: 100
    })
    expect(target).toEqual({ direction: 'up', delta: -68, targetTop: 108 })
  })

  it('顶部边界等于元素顶部时不滚动（严格小于）', () => {
    expect(
      resolveTourScroll({ top: 100, left: 0, width: 100, height: 100 }, viewport, { padding: 8, bottomSafetyOffset: 100, topOffset: 100 })
    ).toBeNull()
  })

  it('底部安全偏移不足时向下滚动', () => {
    const target = resolveTourScroll({ top: 600, left: 0, width: 100, height: 120 }, viewport, {
      padding: 8,
      bottomSafetyOffset: 100,
      topOffset: 0
    })
    expect(target).toEqual({ direction: 'down', delta: 28, targetTop: 572 })
  })

  it('底部刚好相等时不滚动（严格大于）', () => {
    expect(
      resolveTourScroll({ top: 600, left: 0, width: 100, height: 100 }, viewport, { padding: 8, bottomSafetyOffset: 100, topOffset: 0 })
    ).toBeNull()
  })

  it('顶部被遮挡优先于底部（旧版 if/else）', () => {
    const target = resolveTourScroll({ top: 40, left: 0, width: 100, height: 2000 }, viewport, {
      padding: 8,
      bottomSafetyOffset: 100,
      topOffset: 100
    })
    expect(target?.direction).toBe('up')
  })
})

describe('Tour 几何：样式对象序列化', () => {
  it('驼峰转短横线、数字补 px、空值跳过', () => {
    expect(
      tourStyleObjectToString({
        top: 10,
        borderRadius: '6px',
        background: '#FF0000',
        empty: '',
        // @ts-expect-error Runtime guard must ignore an invalid optional style value.
        none: undefined,
        zero: 0
      })
    ).toBe('top:10px;border-radius:6px;background:#FF0000;zero:0px;')
    expect(tourStyleObjectToString(null)).toBe('')
  })
})
