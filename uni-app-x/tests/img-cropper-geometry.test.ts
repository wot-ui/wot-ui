import { describe, expect, it } from 'vitest'
import {
  clampTransform,
  computeCutRect,
  computeImageBox,
  coverScale,
  isCompatiblePixelSize,
  isCompatibleRatio,
  isCutValid,
  normalizeAngle,
  normalizeExportScale,
  normalizeMaxScale,
  parseAspectRatio,
  parseImageLength,
  resolveExportPixels,
  resolveExportTransform,
  rotatedBox,
  TOP_PERCENT
} from '../uni_modules/wot-ui-x/components/wd-img-cropper/geometry'

/**
 * 纯几何边界：裁剪框、尺寸单位、缩放/位移夹取、旋转归一化、导出像素。
 * 这些断言不依赖 DOM/Canvas，可直接在 Node 中证明不会产生 NaN 或露底。
 */

describe('裁剪框与比例', () => {
  it('窄屏 1:1 按宽度铺满并水平/垂直居中', () => {
    const cut = computeCutRect(375, 667, '1:1')
    expect(cut.width).toBeCloseTo(335)
    expect(cut.height).toBeCloseTo(335)
    expect(cut.left).toBeCloseTo(20)
    expect(cut.top).toBeCloseTo((667 * TOP_PERCENT - 335) / 2)
  })

  it('宽屏 1:1 受 85% 视口高度约束且水平居中', () => {
    const cut = computeCutRect(1440, 900, '1:1')
    expect(cut.width).toBeCloseTo(765)
    expect(cut.height).toBeCloseTo(765)
    expect(cut.left).toBeCloseTo((1440 - 765) / 2)
    expect(cut.top).toBeCloseTo(0)
  })

  it('3:2 / 16:9 / 16:10 保持比例', () => {
    expect(computeCutRect(375, 667, '3:2').width / computeCutRect(375, 667, '3:2').height).toBeCloseTo(1.5)
    expect(computeCutRect(375, 667, '16:9').width / computeCutRect(375, 667, '16:9').height).toBeCloseTo(16 / 9)
    expect(computeCutRect(375, 667, '16:10').width / computeCutRect(375, 667, '16:10').height).toBeCloseTo(1.6)
  })

  it('非法比例逐项回退 1，不会 NaN', () => {
    expect(parseAspectRatio('abc')).toEqual({ width: 1, height: 1 })
    expect(parseAspectRatio('3:0')).toEqual({ width: 3, height: 1 })
    expect(parseAspectRatio('')).toEqual({ width: 1, height: 1 })
    expect(parseAspectRatio(undefined)).toEqual({ width: 1, height: 1 })
    const cut = computeCutRect(375, 667, '3:0')
    expect(Number.isFinite(cut.width)).toBe(true)
    expect(cut.width / cut.height).toBeCloseTo(3)
  })

  it('视口为 0 时返回 0 尺寸并标记不可用', () => {
    const cut = computeCutRect(0, 0, '1:1')
    expect(cut).toEqual({ width: 0, height: 0, left: 0, top: 0 })
    expect(isCutValid(cut)).toBe(false)
    expect(isCutValid(computeCutRect(375, 667, '1:1'))).toBe(true)
  })
})

describe('图片初始尺寸单位', () => {
  it('number / 300 / 300px / 30% 都能解析', () => {
    expect(parseImageLength(300, 375)).toBe(300)
    expect(parseImageLength('300', 375)).toBe(300)
    expect(parseImageLength('300px', 375)).toBe(300)
    expect(parseImageLength('30%', 375)).toBeCloseTo(112.5)
    expect(parseImageLength('12.5px', 375)).toBeCloseTo(12.5)
  })

  it('空串、非法、非正数回退 null', () => {
    expect(parseImageLength('', 375)).toBeNull()
    expect(parseImageLength('abc', 375)).toBeNull()
    expect(parseImageLength('0px', 375)).toBeNull()
    expect(parseImageLength(0, 375)).toBeNull()
    expect(parseImageLength(-10, 375)).toBeNull()
    expect(parseImageLength('10e', 375)).toBeNull()
  })

  it('不设尺寸时按裁剪框锁边，宽图以高度为准', () => {
    const cut = computeCutRect(200, 300, '1:1')
    const box = computeImageBox({ width: 3000, height: 2000 }, cut, '', '', 200, 300)
    expect(box.height).toBeCloseTo(cut.height)
    expect(box.width / box.height).toBeCloseTo(1.5)
  })

  it('只设高度按原始比例推宽；只设宽度按宽度推高；同时设置时宽度优先（旧版语义）', () => {
    const cut = computeCutRect(200, 300, '1:1')
    expect(computeImageBox({ width: 300, height: 200 }, cut, '', 100, 200, 300)).toEqual({ width: 150, height: 100 })
    expect(computeImageBox({ width: 300, height: 200 }, cut, 150, '', 200, 300)).toEqual({ width: 150, height: 100 })
    expect(computeImageBox({ width: 300, height: 200 }, cut, 150, 50, 200, 300)).toEqual({ width: 150, height: 100 })
  })

  it('百分比按窗口宽高换算', () => {
    const cut = computeCutRect(200, 300, '1:1')
    expect(computeImageBox({ width: 300, height: 200 }, cut, '50%', '', 200, 300)).toEqual({ width: 100, height: 200 / 3 })
    expect(computeImageBox({ width: 300, height: 200 }, cut, '', '50%', 200, 300)).toEqual({ width: 225, height: 150 })
  })

  it('带 px 的非法旧输入不再产生 NaN，按未设置处理', () => {
    const cut = computeCutRect(200, 300, '1:1')
    const box = computeImageBox({ width: 300, height: 200 }, cut, 'abc', 'oops', 200, 300)
    expect(box.height).toBeCloseTo(cut.height)
    expect(Number.isFinite(box.width)).toBe(true)
    expect(Number.isFinite(box.height)).toBe(true)
  })

  it('自然尺寸非法时返回 0 盒子', () => {
    const cut = computeCutRect(200, 300, '1:1')
    expect(computeImageBox({ width: 0, height: 0 }, cut, '', '', 200, 300)).toEqual({ width: 0, height: 0 })
    expect(computeImageBox({ width: Number.NaN, height: 100 }, cut, '', '', 200, 300)).toEqual({ width: 0, height: 0 })
  })
})

describe('角度与缩放', () => {
  it('角度按最接近的 90 度取整（旧版 watch 语义）', () => {
    expect(normalizeAngle(0)).toBe(0)
    expect(normalizeAngle(44)).toBe(0)
    expect(normalizeAngle(45)).toBe(90)
    expect(normalizeAngle(100)).toBe(90)
    expect(normalizeAngle(225)).toBe(270)
    expect(normalizeAngle(-90)).toBe(-90)
    expect(normalizeAngle(-45)).toBe(0)
    expect(normalizeAngle(Number.NaN)).toBe(0)
    expect(normalizeAngle(undefined)).toBe(0)
  })

  it('旋转 90/270 时轴对齐盒子宽高互换', () => {
    expect(rotatedBox({ width: 100, height: 50 }, 90)).toEqual({ width: 50, height: 100 })
    expect(rotatedBox({ width: 100, height: 50 }, 180)).toEqual({ width: 100, height: 50 })
    expect(rotatedBox({ width: 100, height: 50 }, 270)).toEqual({ width: 50, height: 100 })
    expect(rotatedBox({ width: 100, height: 50 }, 0)).toEqual({ width: 100, height: 50 })
  })

  it('覆盖比例取宽高比例的较大值', () => {
    const cut = { width: 200, height: 100, left: 0, top: 0 }
    expect(coverScale({ width: 100, height: 200 }, 0, cut)).toBe(2)
    expect(coverScale({ width: 100, height: 200 }, 90, cut)).toBe(1)
  })

  it('缩放限制：不低于覆盖、不高于 maxScale；maxScale 更小时覆盖优先', () => {
    const cut = { width: 100, height: 100, left: 10, top: 10 }
    const box = { width: 100, height: 100 }
    expect(clampTransform({ box, angle: 0, scale: 0.2, left: 60, top: 60, cut, maxScale: 3 }).scale).toBe(1)
    expect(clampTransform({ box, angle: 0, scale: 5, left: 60, top: 60, cut, maxScale: 3 }).scale).toBe(3)
    expect(clampTransform({ box, angle: 0, scale: 5, left: 60, top: 60, cut, maxScale: 0.5 }).scale).toBe(1)
    expect(normalizeMaxScale(0)).toBe(Number.POSITIVE_INFINITY)
    expect(normalizeMaxScale(Number.NaN)).toBe(Number.POSITIVE_INFINITY)
  })

  it('平移被夹在“完整覆盖裁剪框”的区间内', () => {
    const cut = { width: 100, height: 100, left: 10, top: 10 }
    const box = { width: 200, height: 100 }
    const clampedLeft = clampTransform({ box, angle: 0, scale: 1, left: 10000, top: 60, cut, maxScale: 3 })
    const clampedRight = clampTransform({ box, angle: 0, scale: 1, left: -10000, top: 60, cut, maxScale: 3 })
    expect(clampedLeft.left).toBeCloseTo(110) // cut.left + halfW = 10 + 100
    expect(clampedRight.left).toBeCloseTo(10) // cut.left + cutW - halfW = 10 + 100 - 100
    expect(clampedLeft.top).toBeCloseTo(60)
    expect(clampedRight.top).toBeCloseTo(60)
  })

  it('旋转后按互换后的盒子夹取', () => {
    const cut = { width: 100, height: 100, left: 0, top: 0 }
    const box = { width: 200, height: 100 }
    const state = clampTransform({ box, angle: 90, scale: 1, left: 10000, top: 10000, cut, maxScale: 3 })
    expect(state.scale).toBe(1)
    expect(state.left).toBeCloseTo(50) // 旋转后宽 100，中心固定 50
    expect(state.top).toBeCloseTo(100) // 旋转后高 200，中心可在 [100,100]
  })

  it('非法中心/缩放回退到合法值', () => {
    const cut = { width: 100, height: 100, left: 0, top: 0 }
    const state = clampTransform({
      box: { width: 100, height: 100 },
      angle: 0,
      scale: Number.NaN,
      left: Number.NaN,
      top: Number.NaN,
      cut,
      maxScale: 3
    })
    expect(state.scale).toBe(1)
    expect(state.left).toBe(50)
    expect(state.top).toBe(50)
  })
})

describe('导出尺寸与变换', () => {
  it('导出像素 = 逻辑尺寸 × exportScale，非法倍率回退 1，上限 10', () => {
    const cut = { width: 160, height: 90, left: 0, top: 0 }
    expect(resolveExportPixels(cut, 2)).toEqual({ width: 320, height: 180 })
    expect(resolveExportPixels(cut, 1.5)).toEqual({ width: 240, height: 135 })
    expect(resolveExportPixels(cut, 0)).toEqual({ width: 160, height: 90 })
    expect(resolveExportPixels(cut, Number.NaN)).toEqual({ width: 160, height: 90 })
    expect(normalizeExportScale(100)).toBe(10)
  })

  it('导出变换把可见图的中心换算到裁剪框坐标系', () => {
    const cut = { width: 160, height: 120, left: 20, top: 30 }
    const transform = resolveExportTransform({ scale: 2, left: 120, top: 90 }, { width: 200, height: 100 }, 90, cut)
    expect(transform.centerX).toBeCloseTo(100)
    expect(transform.centerY).toBeCloseTo(60)
    expect(transform.drawWidth).toBeCloseTo(400)
    expect(transform.drawHeight).toBeCloseTo(200)
    expect(transform.angleRad).toBeCloseTo(Math.PI / 2)
  })

  it('尺寸容差能识别重复乘 DPR（比例相同、尺寸成倍）', () => {
    expect(isCompatiblePixelSize({ width: 320, height: 180 }, { width: 320, height: 180 })).toBe(true)
    expect(isCompatiblePixelSize({ width: 322, height: 181 }, { width: 320, height: 180 })).toBe(true)
    expect(isCompatiblePixelSize({ width: 640, height: 360 }, { width: 320, height: 180 })).toBe(false)
    expect(isCompatiblePixelSize({ width: 320, height: 300 }, { width: 320, height: 180 })).toBe(false)
    expect(isCompatibleRatio({ width: 321, height: 180 }, { width: 320, height: 180 })).toBe(true)
    expect(isCompatibleRatio({ width: 320, height: 181 }, { width: 320, height: 180 })).toBe(true)
  })
})
