import { describe, expect, it } from 'vitest'
import {
  calculateLineWidth,
  computeSpeed,
  distanceBetween,
  drawLine,
  drawPressureSegment,
  drawStraightSegment,
  getDefaultLineWidth,
  isTransparentColor,
  normalizeColor,
  paintSignature,
  resolveCurveControls,
  type PressureOptions
} from '../uni_modules/wot-ui-x/components/wd-signature/draw'
import {
  assertSignatureImage,
  normalizeSignatureExportScale,
  normalizeSignatureQuality,
  parseSignatureDataUrl,
  readSignatureDataUrlInfo,
  readSignatureImageInfo,
  resolvePixelSize,
  resolveResultSize,
  resolveSignatureMimeType
} from '../uni_modules/wot-ui-x/components/wd-signature/export'
import { mapClientToCanvas, normalizeRotationAngle, readTouchClient } from '../uni_modules/wot-ui-x/components/wd-signature/touch'
import type { Line } from '../uni_modules/wot-ui-x/components/wd-signature/types'
import {
  createJpegHeaderBase64,
  createPngBase64,
  fixtureDataUrl,
  readFixture,
  Fake2DContext,
  FakeElement
} from './signature-fixtures/signature-harness'

/**
 * Signature 纯逻辑契约：颜色/笔锋公式/贝塞尔控制点/触点反变换/图片头部解析。
 * 这些断言不代替原生 Canvas 像素与真机触摸，只锁定可离线验证的语义。
 */

const pressureOptions = (overrides: Partial<PressureOptions> = {}): PressureOptions => ({
  pressure: true,
  lineWidth: 3,
  minWidth: 2,
  maxWidth: 6,
  minSpeed: 1.5,
  ...overrides
})

function createContext() {
  return new Fake2DContext(new FakeElement())
}

describe('颜色规范化与透明判断', () => {
  it('8 位十六进制在不透明时压成 6 位，半透明转 rgba', () => {
    expect(normalizeColor('#FFFFFFFF')).toBe('#FFFFFF')
    expect(normalizeColor('#f5f5f5FF')).toBe('#f5f5f5')
    expect(normalizeColor('#00000080')).toBe('rgba(0, 0, 0, 0.502)')
    expect(normalizeColor('#00000000')).toBe('rgba(0, 0, 0, 0)')
  })

  it('4 位十六进制与空值有明确兜底', () => {
    expect(normalizeColor('#ffff')).toBe('#fff')
    expect(normalizeColor('#0000')).toBe('rgba(0, 0, 0, 0)')
    expect(normalizeColor('', '#123456')).toBe('#123456')
    expect(normalizeColor(undefined, '#123456')).toBe('#123456')
    expect(normalizeColor('red')).toBe('red')
  })

  it('透明色覆盖透明关键字、rgba/hsla 与 8/4 位 alpha', () => {
    for (const value of [undefined, '', 'transparent', 'none', '#0000', '#00000000', 'rgba(0, 0, 0, 0)', 'hsla(0, 0%, 0%, 0)']) {
      expect(isTransparentColor(value)).toBe(true)
    }
    for (const value of ['#fff', '#00000080', 'rgba(0, 0, 0, 0.2)', '#f5f5f5', 'red']) {
      expect(isTransparentColor(value)).toBe(false)
    }
  })
})

describe('笔锋速度模拟公式', () => {
  it('关闭笔锋时始终返回 lineWidth', () => {
    expect(calculateLineWidth(100, pressureOptions({ pressure: false }))).toBe(3)
  })

  it('慢速得到最大宽度、快速被钳到最小宽度', () => {
    expect(calculateLineWidth(0, pressureOptions())).toBe(6)
    expect(calculateLineWidth(1.5, pressureOptions())).toBe(6)
    expect(calculateLineWidth(100, pressureOptions())).toBe(2)
    expect(calculateLineWidth(Number.NaN, pressureOptions())).toBe(6)
  })

  it('支持自定义 minSpeed / minWidth / maxWidth', () => {
    expect(calculateLineWidth(30, pressureOptions({ minSpeed: 3, minWidth: 1, maxWidth: 9 }))).toBe(1)
    expect(calculateLineWidth(3, pressureOptions({ minSpeed: 3, minWidth: 1, maxWidth: 9 }))).toBe(9)
  })

  it('默认宽度在笔锋模式取最大/最小平均，否则取 lineWidth', () => {
    expect(getDefaultLineWidth(pressureOptions())).toBe(4)
    expect(getDefaultLineWidth(pressureOptions({ pressure: false }))).toBe(3)
    expect(getDefaultLineWidth(pressureOptions({ pressure: false, lineWidth: 7 }))).toBe(7)
  })

  it('距离与速度使用同一时间戳兜底，避免除零', () => {
    const from = { x: 0, y: 0, t: 100 }
    const to = { x: 3, y: 4, t: 100 }
    expect(distanceBetween(from, to)).toBe(5)
    expect(computeSpeed(from, to)).toBeCloseTo(50)
    expect(computeSpeed(from, { x: 10, y: 0, t: 110 })).toBeCloseTo(1)
  })
})

describe('贝塞尔控制点（旧版公式）', () => {
  it('距离不超过 2 时取中点', () => {
    const controls = resolveCurveControls({ x: 0, y: 0, t: 0 }, { x: 1, y: 1, t: 1, speed: 0 }, 1.5)
    expect(controls).toEqual({ lastX1: 0.5, lastY1: 0.5, lastX2: 0.5, lastY2: 0.5 })
  })

  it('速度因子按 0.1–0.9 钳制，控制点落在两点之间', () => {
    const controls = resolveCurveControls({ x: 0, y: 0, t: 0 }, { x: 10, y: 0, t: 1000, speed: 0.01 }, 1.5)
    expect(controls.lastX1).toBeCloseTo(2.3)
    expect(controls.lastY1).toBeCloseTo(0)
    expect(controls.lastX2).toBeCloseTo(7.7)
    expect(controls.lastY2).toBeCloseTo(0)

    const fast = resolveCurveControls({ x: 0, y: 0, t: 0 }, { x: 10, y: 0, t: 1, speed: 1000 }, 1.5)
    expect(fast.lastX1).toBeCloseTo(4.7)
    expect(fast.lastX2).toBeCloseTo(5.3)
  })
})

describe('绘制指令', () => {
  it('普通线宽按颜色/宽度逐段描边', () => {
    const context = createContext()
    drawStraightSegment(context, { x: 1, y: 2, t: 0 }, { x: 5, y: 6, t: 10 }, '#0083ff', 4)
    expect(context.ops.map((op) => op.type)).toEqual(['beginPath', 'moveTo', 'lineTo', 'stroke'])
    expect(context.ops[1]).toMatchObject({ x: 1, y: 2 })
    expect(context.ops[2]).toMatchObject({ x: 5, y: 6 })
    expect(context.ops[3]).toMatchObject({ lineWidth: 4, strokeStyle: '#0083ff', lineCap: 'round', lineJoin: 'round' })
  })

  it('笔锋段在缺少控制点时跳过；首点只画一段曲线，后续点画两段', () => {
    const line: Line = { color: '#000', width: 4, isPressure: true, points: [] }
    const context = createContext()

    drawPressureSegment(context, { x: 0, y: 0, t: 0 }, { x: 10, y: 0, t: 1, lastX1: 3, lastY1: 0, lastX2: 7, lastY2: 0 }, line)
    expect(context.ops).toHaveLength(0)

    drawPressureSegment(
      context,
      { x: 0, y: 0, t: 0, lastX1: 1, lastY1: 2, lastX2: 3, lastY2: 4, isFirstPoint: true },
      { x: 10, y: 0, t: 1, lastX1: 5, lastY1: 6, lastX2: 7, lastY2: 8, lineWidth: 3 },
      line
    )
    expect(context.ops.filter((op) => op.type === 'quadraticCurveTo')).toHaveLength(1)
    expect(context.ops[1]).toMatchObject({ type: 'moveTo', x: 3, y: 4 })
    expect(context.ops[2]).toMatchObject({ type: 'quadraticCurveTo', cpx: 0, cpy: 0, x: 5, y: 6 })
    expect(context.ops[3]).toMatchObject({ type: 'stroke', lineWidth: 3 })

    const second = createContext()
    drawPressureSegment(
      second,
      { x: 0, y: 0, t: 0, lastX1: 1, lastY1: 2, lastX2: 3, lastY2: 4 },
      { x: 10, y: 0, t: 1, lastX1: 5, lastY1: 6, lastX2: 7, lastY2: 8, lineWidth: 3 },
      line
    )
    expect(second.ops.filter((op) => op.type === 'quadraticCurveTo')).toHaveLength(2)
  })

  it('单点笔迹重绘为圆点（旧版计入历史但不绘制，这里记录为缺陷修正）', () => {
    const context = createContext()
    drawLine(context, { points: [{ x: 20, y: 30, t: 0 }], color: '#f00', width: 6 })
    expect(context.ops.map((op) => op.type)).toEqual(['beginPath', 'arc', 'fill'])
    expect(context.ops[1]).toMatchObject({ x: 20, y: 30, radius: 3 })
    expect(context.ops[2]).toMatchObject({ fillStyle: '#f00' })
  })

  it('paintSignature：透明底只清屏、不透明底铺底、JPG 透明底合成白色', () => {
    const lines: Line[] = [
      {
        points: [
          { x: 0, y: 0, t: 0 },
          { x: 10, y: 10, t: 1 }
        ],
        color: '#000',
        width: 3
      }
    ]

    const transparent = createContext()
    paintSignature(transparent, { width: 100, height: 50, backgroundColor: 'transparent', lines })
    expect(transparent.ops[0]).toMatchObject({ type: 'clearRect', width: 100, height: 50 })
    expect(transparent.ops.some((op) => op.type === 'fillRect')).toBe(false)
    expect(transparent.ops.some((op) => op.type === 'lineTo')).toBe(true)

    const opaque = createContext()
    paintSignature(opaque, { width: 100, height: 50, backgroundColor: '#f5f5f5', lines })
    expect(opaque.ops[1]).toMatchObject({ type: 'fillRect', fillStyle: '#f5f5f5' })

    const jpeg = createContext()
    paintSignature(jpeg, { width: 100, height: 50, backgroundColor: 'transparent', lines, jpegBackground: true })
    expect(jpeg.ops[1]).toMatchObject({ type: 'fillRect', fillStyle: '#FFFFFF' })
    // 先铺白底，再画笔迹：JPEG 没有 alpha 通道。
    const firstPath = jpeg.ops.findIndex((op) => op.type === 'moveTo')
    const fillIndex = jpeg.ops.findIndex((op) => op.type === 'fillRect')
    expect(fillIndex).toBeGreaterThan(0)
    expect(fillIndex).toBeLessThan(firstPath)
  })

  it('尺寸非法时不做任何绘制', () => {
    const context = createContext()
    paintSignature(context, { width: 0, height: 50, lines: [] })
    expect(context.ops).toHaveLength(0)
  })
})

describe('触点坐标换算', () => {
  const rect = { left: 10, top: 20, width: 300, height: 150 }

  it('未旋转时以实测矩形左上角为原点', () => {
    expect(mapClientToCanvas({ clientX: 40, clientY: 70, rect, width: 300, height: 150 })).toEqual({ x: 30, y: 50 })
  })

  it('逻辑尺寸与实测尺寸不一致时按比例校正', () => {
    expect(mapClientToCanvas({ clientX: 40, clientY: 70, rect: { ...rect, width: 150, height: 75 }, width: 300, height: 150 })).toEqual({
      x: 60,
      y: 100
    })
  })

  it('矩形缺失、尺寸为 0、非法坐标返回 null', () => {
    expect(mapClientToCanvas({ clientX: 1, clientY: 2, rect: null, width: 300, height: 150 })).toBeNull()
    expect(mapClientToCanvas({ clientX: 1, clientY: 2, rect, width: 0, height: 150 })).toBeNull()
    expect(mapClientToCanvas({ clientX: Number.NaN, clientY: 2, rect, width: 300, height: 150 })).toBeNull()
  })

  it('90° 旋转使用 pivot/origin 反变换：右侧触点对应画布上方', () => {
    const point = mapClientToCanvas({
      clientX: 160,
      clientY: 75,
      rect: null,
      width: 300,
      height: 150,
      rotation: { angle: 90, pivotX: 150, pivotY: 75, originX: 150, originY: 75 }
    })
    expect(point?.x).toBeCloseTo(150)
    expect(point?.y).toBeCloseTo(65)
  })

  it('横屏舞台（-90°）用实际画布偏移反算回本地坐标', () => {
    // 视口 375×812，舞台 812×375 居中；画布左边距 48、上边距 52（工具条 44 + 间距 8）。
    const stageWidth = 812
    const stageHeight = 375
    const rotation = {
      angle: -90,
      pivotX: 375 / 2,
      pivotY: 812 / 2,
      originX: stageWidth / 2 - 48,
      originY: stageHeight / 2 - 52
    }
    // 由本地 (100, 50) 正向推得屏幕点 (102, 664)。
    const point = mapClientToCanvas({ clientX: 102, clientY: 664, rect: null, width: stageWidth - 48, height: 300, rotation })
    expect(point?.x).toBeCloseTo(100)
    expect(point?.y).toBeCloseTo(50)
  })

  it('180° 旋转在未给 origin 时默认画布中心', () => {
    const point = mapClientToCanvas({
      clientX: 280,
      clientY: 150,
      rect,
      width: 300,
      height: 150,
      rotation: { angle: 180 }
    })
    expect(point?.x).toBeCloseTo(30)
    expect(point?.y).toBeCloseTo(20)
  })

  it('角度归一化与整圈等价', () => {
    expect(normalizeRotationAngle(360)).toBe(0)
    expect(normalizeRotationAngle(-360)).toBe(0)
    expect(normalizeRotationAngle(450)).toBe(90)
    expect(normalizeRotationAngle(-450)).toBe(-90)
    expect(normalizeRotationAngle(Number.NaN)).toBe(0)
    expect(mapClientToCanvas({ clientX: 40, clientY: 70, rect, width: 300, height: 150, rotation: { angle: 360 } })).toEqual({ x: 30, y: 50 })
  })

  it('从 touches/changedTouches 读取第一个触点', () => {
    expect(readTouchClient({ touches: [{ clientX: 1, clientY: 2 }] })).toEqual({ clientX: 1, clientY: 2 })
    expect(readTouchClient({ touches: [], changedTouches: [{ clientX: 3, clientY: 4 }] })).toEqual({ clientX: 3, clientY: 4 })
    expect(readTouchClient({ touches: [{ clientX: 1 }] })).toBeNull()
    expect(readTouchClient(null)).toBeNull()
  })
})

describe('图片解析、尺寸与参数归一化', () => {
  it('真实合成 PNG（64×32，RGBA）可解析尺寸与字节数', () => {
    const info = readSignatureImageInfo(readFixture('sample-64x32.png').toString('base64'))
    expect(info).toMatchObject({ type: 'png', width: 64, height: 32, byteLength: 280 })
  })

  it('真实合成 JPG（64×32）可解析 SOF 尺寸', () => {
    const info = readSignatureImageInfo(readFixture('sample-64x32.jpg').toString('base64'))
    expect(info).toMatchObject({ type: 'jpeg', width: 64, height: 32 })
    expect(info?.byteLength).toBeGreaterThan(0)
  })

  it('生成的 PNG / JPEG 头部尺寸与实际一致', () => {
    expect(readSignatureImageInfo(createPngBase64(7, 3))).toMatchObject({ type: 'png', width: 7, height: 3 })
    expect(readSignatureImageInfo(createJpegHeaderBase64(120, 80))).toMatchObject({ type: 'jpeg', width: 120, height: 80 })
    expect(readSignatureImageInfo('not-base64')).toBeNull()
    expect(readSignatureImageInfo('')).toBeNull()
  })

  it('data URL 解析严格区分 PNG/JPEG 与非法内容', () => {
    expect(parseSignatureDataUrl(fixtureDataUrl('sample-64x32.png'))?.mime).toBe('image/png')
    expect(parseSignatureDataUrl(fixtureDataUrl('sample-64x32.jpg'))?.mime).toBe('image/jpeg')
    expect(parseSignatureDataUrl('data:image/webp;base64,AAAA')).toBeNull()
    expect(parseSignatureDataUrl('data:image/png;base64,')).toBeNull()
    expect(parseSignatureDataUrl('https://example.com/a.png')).toBeNull()
    expect(readSignatureDataUrlInfo(fixtureDataUrl('sample-180x90.png'))).toMatchObject({ width: 180, height: 90 })
  })

  it('断言类型与尺寸不匹配时给出明确错误码', () => {
    const info = { type: 'png' as const, width: 64, height: 32, byteLength: 280 }
    expect(assertSignatureImage(info, { type: 'png', width: 64, height: 32 })).toBe(info)
    expect(() => assertSignatureImage(info, { type: 'jpg', width: 64, height: 32 })).toThrowError(/期望 jpeg/)
    expect(() => assertSignatureImage(info, { type: 'png', width: 63, height: 32 })).toThrowError(/尺寸/)
    expect(() => assertSignatureImage(null, { type: 'png', width: 64, height: 32 })).toThrowError(/无法解析/)
  })

  it('quality / exportScale 归一化与结果尺寸', () => {
    expect(normalizeSignatureQuality(0.5)).toBe(0.5)
    expect(normalizeSignatureQuality(2)).toBe(1)
    expect(normalizeSignatureQuality(-1)).toBe(0)
    expect(normalizeSignatureQuality(Number.NaN)).toBe(1)
    expect(normalizeSignatureExportScale(0)).toBe(1)
    expect(normalizeSignatureExportScale(-2)).toBe(1)
    expect(normalizeSignatureExportScale(Number.NaN)).toBe(1)
    expect(normalizeSignatureExportScale(2)).toBe(2)
    expect(normalizeSignatureExportScale(100)).toBe(10)
    expect(resolveResultSize(300, 150, 2)).toEqual({ width: 600, height: 300 })
    expect(resolvePixelSize(300, 150, 2, 3)).toEqual({ width: 1800, height: 900 })
    expect(resolveResultSize(0, 0, 1)).toEqual({ width: 1, height: 1 })
    expect(resolveSignatureMimeType('jpg')).toBe('image/jpeg')
    expect(resolveSignatureMimeType('png')).toBe('image/png')
  })
})
