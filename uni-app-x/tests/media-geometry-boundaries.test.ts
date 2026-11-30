import { describe, expect, it, vi } from 'vitest'
import {
  computeCutRect,
  computeImageBox,
  parseAspectRatio,
  parseImageLength,
  coverScale,
  isCompatibleRatio
} from '../uni_modules/wot-ui-x/components/wd-img-cropper/geometry'
import { mapClientToCanvas, readCanvasLocalTouch, readTouchClient } from '../uni_modules/wot-ui-x/components/wd-signature/touch'
import {
  drawWatermarkImage,
  drawWatermarkText,
  resolveWatermarkTileGeometry,
  wrapWatermarkLines,
  type Watermark2DContext
} from '../uni_modules/wot-ui-x/components/wd-watermark/draw'

it('ImgCropper 非法比例、百分比参考尺寸和空裁剪区安全回退', () => {
  expect(parseAspectRatio('NaN:2')).toEqual({ width: 1, height: 2 })
  expect(parseAspectRatio('2:Infinity')).toEqual({ width: 2, height: 1 })
  expect(computeCutRect(100, 200, '1:1', NaN)).toEqual({ width: 60, height: 60, left: 20, top: 55 })
  for (const value of [null, '', '0%', '10%']) expect(parseImageLength(value, 0)).toBeNull()
  expect(parseImageLength('9'.repeat(400) + 'px', 100)).toBeNull()
  expect(computeImageBox({ width: 10, height: 20 }, { width: 0, height: 0, left: 0, top: 0 }, null, null, 100, 100)).toEqual({ width: 0, height: 0 })
  expect(coverScale({ width: 0, height: 0 }, 0, { width: 100, height: 100, left: 0, top: 0 })).toBe(1)
  expect(isCompatibleRatio({ width: 0, height: 0 }, { width: 100, height: 100 })).toBe(false)
})

it('Signature 触点缺失/非有限值不产生轨迹，结束事件可取 changedTouches', () => {
  expect(readTouchClient({ changedTouches: [{ x: 10, y: 20 }] })).toEqual({ clientX: 10, clientY: 20 })
  expect(readTouchClient(null)).toBeNull()
  expect(readTouchClient({ touches: [{ clientX: NaN, clientY: 2 }] })).toBeNull()
  expect(readCanvasLocalTouch({ changedTouches: [{ x: 1, y: 2 }] })).toEqual({ x: 1, y: 2 })
  expect(readCanvasLocalTouch({ touches: [{ x: Infinity, y: 2 }] })).toBeNull()
  expect(mapClientToCanvas({ clientX: 1, clientY: 2, width: 0, height: 10, rect: null })).toBeNull()
  expect(mapClientToCanvas({ clientX: 1, clientY: 2, width: 10, height: 10, rect: null, rotation: { angle: 90 } })).toBeNull()
})

function context(): Watermark2DContext {
  return {
    font: '',
    fillStyle: '',
    textAlign: '',
    textBaseline: '',
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    clearRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text) => ({ width: text.length * 10 })),
    drawImage: vi.fn()
  }
}
const tile = { areaWidth: 100, areaHeight: 100, width: 100, height: 100, gutterX: 0, gutterY: 0, layout: 'grid' as const }
describe('Watermark 绘制边界', () => {
  it('非法区域不绘制，非法块尺寸和间距回到有限默认值', () => {
    expect(resolveWatermarkTileGeometry({ ...tile, areaWidth: NaN })).toBeNull()
    expect(resolveWatermarkTileGeometry({ ...tile, width: NaN, height: Infinity, gutterX: NaN, gutterY: Infinity })).toMatchObject({
      tileWidth: 100,
      tileHeight: 100,
      columns: 1,
      rows: 1
    })
    const ctx = context()
    expect(drawWatermarkImage(ctx, {}, { ...tile, areaWidth: 0, imageWidth: 20, imageHeight: 20, rotate: 0 })).toBe(false)
    expect(ctx.clearRect).not.toHaveBeenCalled()
  })
  it('测字异常/缺失结果不抛错，零或非有限行宽仍保留完整 Unicode 字符', () => {
    const ctx = context()
    expect(wrapWatermarkLines(ctx, '', 20)).toEqual([])
    expect(wrapWatermarkLines(ctx, '😀中', NaN)).toEqual(['😀', '中'])
    vi.mocked(ctx.measureText).mockImplementation(() => {
      throw new Error('测字失败')
    })
    expect(wrapWatermarkLines(ctx, '😀中', 10)).toEqual(['😀中'])
    vi.mocked(ctx.measureText).mockReturnValue({ width: NaN })
    expect(wrapWatermarkLines(ctx, '内容', 10)).toEqual(['内容'])
    vi.mocked(ctx.measureText).mockReturnValue(undefined as unknown as { width: number })
    expect(wrapWatermarkLines(ctx, '内容', 10)).toEqual(['内容'])
  })
  it('空文本只清除旧帧；非法字号/角度安全回退，图片尺寸保持有限', () => {
    const ctx = context()
    const options = { ...tile, content: '', color: '#000', size: NaN, fontStyle: 'normal', fontWeight: 400, fontFamily: 'sans-serif', rotate: NaN }
    expect(drawWatermarkText(ctx, options)).toBe(true)
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 100, 100)
    expect(ctx.fillText).not.toHaveBeenCalled()
    expect(drawWatermarkText(ctx, { ...options, content: '文本' })).toBe(true)
    expect(ctx.font).toContain('14px')
    expect(ctx.rotate).toHaveBeenCalledWith((-25 * Math.PI) / 180)
    expect(drawWatermarkImage(ctx, {}, { ...tile, imageWidth: NaN, imageHeight: Infinity, rotate: NaN })).toBe(true)
    expect(ctx.drawImage).toHaveBeenCalledWith({}, -50, -50, 100, 100)
  })
})
