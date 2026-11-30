import { afterEach, expect, it, vi } from 'vitest'
import {
  calculateLineWidth,
  drawLine,
  drawPressureSegment,
  isTransparentColor,
  type Signature2DContext
} from '../uni_modules/wot-ui-x/components/wd-signature/draw'
import { normalizeRotationAngle } from '../uni_modules/wot-ui-x/components/wd-signature/touch'
import { createWatermarkCanvasSurface, type WatermarkSurfaceContext } from '../uni_modules/wot-ui-x/components/wd-watermark/canvas'
import { drawWatermarkText } from '../uni_modules/wot-ui-x/components/wd-watermark/draw'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it.each([
  ['rgb(10, 20, 30)', false],
  ['hsl(120, 50%, 50%)', false],
  ['#1230', true],
  ['#1234', false],
  ['#12345600', true]
] as const)('Signature 颜色 %s 的透明状态为 %s', (color, transparent) => {
  expect(isTransparentColor(color)).toBe(transparent)
})
it.each([
  [270, -90],
  [-270, 90],
  [-180, 180],
  [-360, 0]
])('Signature 旋转 %s 归一为 %s', (angle, expected) => {
  expect(normalizeRotationAngle(angle)).toBe(expected)
})
it('Signature 非有限笔宽回退，速度阈值为零仍返回有限笔锋宽度', () => {
  const options = { pressure: false, lineWidth: NaN, minWidth: NaN, maxWidth: Infinity, minSpeed: 0 }
  expect(calculateLineWidth(1, options)).toBe(3)
  expect(calculateLineWidth(NaN, { ...options, pressure: true })).toBe(6)
  expect(calculateLineWidth(100, { ...options, pressure: true })).toBe(2)
})
it('Signature 空历史和缺少当前控制点不产生绘制，有控制点时使用笔画默认宽度', () => {
  const ctx: Signature2DContext = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
    lineJoin: '',
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn()
  }
  const line = { points: [], width: 4, color: '#000', isPressure: true }
  drawLine(ctx, line)
  const previous = { x: 10, y: 10, t: 0, lastX1: 4, lastY1: 4, lastX2: 8, lastY2: 8 }
  drawPressureSegment(ctx, previous, { x: 20, y: 20, t: 1 }, line)
  expect(ctx.stroke).not.toHaveBeenCalled()
  drawPressureSegment(ctx, previous, { x: 20, y: 20, t: 1, lastX1: 15, lastY1: 15 }, line)
  expect(ctx.lineWidth).toBe(4)
  expect(ctx.quadraticCurveTo).toHaveBeenNthCalledWith(1, 10, 10, 15, 15)
  expect(ctx.quadraticCurveTo).toHaveBeenNthCalledWith(2, 10, 10, 8, 8)
})

function watermarkContext(): WatermarkSurfaceContext {
  return {
    canvas: { width: 0, height: 0 },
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
    measureText: vi.fn(() => ({ width: 10 })),
    drawImage: vi.fn(),
    scale: vi.fn()
  }
}
it.each(['setTransform', 'resetTransform', 'resize'] as const)('Watermark %s 准备位图并在 DPR 改变后重设尺寸', async (mode) => {
  const ctx = watermarkContext()
  if (mode === 'setTransform') ctx.setTransform = vi.fn()
  if (mode === 'resetTransform') ctx.resetTransform = vi.fn()
  let dpr = 2
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ pixelRatio: dpr }),
    createCanvasContextAsync: (request: { success: (context: unknown) => void }) => request.success({ getContext: () => ctx })
  })
  const surface = await createWatermarkCanvasSurface({ id: 'watermark' })
  expect(surface.prepare(100, 50)).toEqual({ pixelWidth: 200, pixelHeight: 100 })
  dpr = 3
  expect(surface.prepare(80, 40)).toEqual({ pixelWidth: 240, pixelHeight: 120 })
  expect(ctx.canvas).toEqual({ width: 240, height: 120 })
  expect(ctx.scale).toHaveBeenNthCalledWith(1, 2, 2)
  expect(ctx.scale).toHaveBeenNthCalledWith(2, 3, 3)
  if (ctx.setTransform) expect(ctx.setTransform).toHaveBeenCalledTimes(2)
  if (ctx.resetTransform) expect(ctx.resetTransform).toHaveBeenCalledTimes(2)
  surface.dispose()
})
it('Watermark 迟到的图片回调不重复完成或恢复已销毁的 surface', async () => {
  vi.useFakeTimers()
  const ctx = watermarkContext()
  const image = { src: '', width: 20, height: 20, onload: null as (() => void) | null, onerror: null as (() => void) | null }
  vi.stubGlobal('uni', {
    createCanvasContextAsync: (request: { success: (context: unknown) => void }) =>
      request.success({ getContext: () => ctx, createImage: () => image })
  })
  const surface = await createWatermarkCanvasSurface({ id: 'watermark' })
  const pending = surface.loadImage('/image.png')
  const loaded = image.onload!,
    failed = image.onerror!
  loaded()
  await expect(pending).resolves.toBe(image)
  surface.dispose()
  failed()
  loaded()
  expect(surface.disposed).toBe(true)
  expect(image.onload).toBeNull()
  expect(image.onerror).toBeNull()
  expect(vi.getTimerCount()).toBe(0)
})
it('Watermark 无效区域不清屏，非字符串内容按空帧清理', () => {
  const ctx = watermarkContext()
  const options = {
    areaWidth: 100,
    areaHeight: 100,
    width: 100,
    height: 100,
    gutterX: 0,
    gutterY: 0,
    layout: 'grid' as const,
    content: null as unknown as string,
    color: '#000',
    size: 14,
    fontStyle: 'normal',
    fontWeight: 400,
    fontFamily: 'sans-serif',
    rotate: 0
  }
  expect(drawWatermarkText(ctx, { ...options, areaWidth: 0 })).toBe(false)
  expect(ctx.clearRect).not.toHaveBeenCalled()
  expect(drawWatermarkText(ctx, options)).toBe(true)
  expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 100, 100)
  expect(ctx.fillText).not.toHaveBeenCalled()
})
