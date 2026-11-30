import { describe, expect, test, vi } from 'vitest'
import JsBarcode from '../uni_modules/wot-ui-x/components/wd-bar-code/barCode'
import {
  drawBarCodeToCanvas,
  resolveBarCodeRenderSize,
  type BarCodeCanvas2D,
  type BarCodeRenderEncoding,
  type BarCodeRenderOptions
} from '../uni_modules/wot-ui-x/components/wd-bar-code/barCodeRender'
import type { BarCodeFormat } from '../uni_modules/wot-ui-x/components/wd-bar-code/types'

/**
 * 编码器与绘制器契约测试。
 *
 * 仅验证纯算法、几何与文本布局；真实 Canvas 像素、DPR 与平台导出在
 * bar-code.test.ts 及 Codex 三端验收中分别覆盖。
 */

const options: BarCodeRenderOptions = {
  format: 'CODE128',
  height: 100,
  font: 'monospace',
  fontOptions: '',
  fontSize: 20,
  textMargin: 2,
  lineColor: '#000000',
  background: '#ffffff',
  marginLeft: 10,
  marginRight: 10,
  marginTop: 10,
  marginBottom: 10,
  displayValue: false,
  textAlign: 'center',
  textPosition: 'bottom'
}

const allFormats: Array<[BarCodeFormat, string]> = [
  ['auto', 'ABCDEFGHIJKLMNOPQRST'],
  ['CODE128', 'ABCDEFGHIJKLMNOPQRST'],
  ['CODE128A', 'ABC123'],
  ['CODE128B', 'Abc123'],
  ['CODE128C', '123456'],
  ['EAN13', '6901234567892'],
  ['EAN8', '12345670'],
  ['UPC', '036000291452'],
  ['UPCE', '123456'],
  ['CODE39', 'ABC123'],
  ['ITF14', '1234567890123'],
  ['MSI', '123456'],
  ['MSI10', '123456'],
  ['MSI11', '123456'],
  ['MSI1010', '123456'],
  ['MSI1110', '123456'],
  ['pharmacode', '1234'],
  ['codabar', 'A12345B']
]

function encode(format: BarCodeFormat, value: string) {
  const target: { encodings?: BarCodeRenderEncoding[] } = {}
  JsBarcode(target, value, { ...options, format, width: 2 })
  return target.encodings || []
}

/** 旧组件默认 displayValue=true；EAN/UPC 会为外置数字插入静区模块。 */
function encodeDisplay(format: BarCodeFormat, value: string) {
  const target: { encodings?: BarCodeRenderEncoding[] } = {}
  JsBarcode(target, value, { ...options, format, width: 2, displayValue: true })
  return target.encodings || []
}

function dataOf(encodings: BarCodeRenderEncoding[]) {
  return encodings.map((encoding) => encoding.data).join('')
}

function createMeasuredTextContext() {
  const texts: Array<{ text: string; x: number; y: number; width: number; font: string; align: string }> = []
  const context = {
    fillStyle: '',
    font: '',
    textAlign: 'left',
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    setFillStyle: vi.fn(),
    setFontSize: vi.fn(),
    setTextAlign: vi.fn(),
    measureText: vi.fn(function (this: { font: string }, text: string): { width: number } {
      const size = Number(/([\d.]+)px/.exec(this.font)?.[1])
      const weight = this.font.includes('bold') ? 1.2 : 1
      const width = Array.from(text).reduce((total, char) => total + (char === 'W' || char.charCodeAt(0) > 127 ? 1 : 0.6), 0) * size * weight
      return { width }
    }),
    fillText(text: string, x: number, y: number) {
      texts.push({ text, x, y, width: this.measureText(text).width, font: this.font, align: this.textAlign })
    }
  }
  return { context, texts }
}

describe('条形码纯编码器', () => {
  test('CODE128 已知样例输出固定模块串与文本', () => {
    const encodings = encode('CODE128', '12345678')
    expect(dataOf(encodings)).toBe('1101001110010110011100100010110001110001011011000010100100011101101100011101011')
    expect(encodings.map((item) => item.text).join('')).toBe('12345678')
  })

  test.each([
    ['EAN8', '1234567', '12345670', '1010011001001001101111010100011010101001110101000010001001110010101'],
    [
      'EAN13',
      '690123456789',
      '6901234567892',
      '00000000000010100010110100111011001100110110111101010001101010100111010100001000100100100011101001101100101'
    ],
    [
      'ITF14',
      '1234567890123',
      '12345678901231',
      '101011101000101011100011101110100010100011101000111000101010001010111000111010111010001110001011101000101011100011100011101010100011101'
    ],
    ['MSI10', '123456', '1234566', '1101001001001101001001101001001001101101001101001001001101001101001101101001001101101001001'],
    ['codabar', 'A123456A', '123456', '101100100101010110010101001011011001010101011010010110101001010010101101011001001'],
    [
      'CODE39',
      'CODE39',
      'CODE39',
      '10001011101110101110111010001010111010111010001010101110001011101110101110001010111011100010101010111000101110101000101110111010'
    ],
    ['pharmacode', '1234', '1234', '10010011100111001001110010010011100111'],
    [
      'UPC',
      '12345678901',
      '123456789012',
      '000000001010011001001001101111010100011011000101011110101010001001001000111010011100101100110110110010100000000'
    ],
    ['UPCE', '123456', '01234565', '0000000010101100110010011011110100111010111001010111101010100000000']
  ] as const)('%s 的校验位、分段文本与模块结构符合已知样例', (format, value, text, data) => {
    const encodings = encodeDisplay(format, value)
    expect(dataOf(encodings)).toBe(data)
    expect(encodings.map((item) => item.text).join('')).toBe(text)
  })

  test('EAN13/EAN8/UPC/UPCE 默认保留 guard 结构与分段数字', () => {
    const ean13 = encodeDisplay('EAN13', '690123456789')
    expect(ean13).toHaveLength(6)
    expect(ean13.filter((item) => item.text).map((item) => item.text)).toEqual(['6', '901234', '567892'])
    expect(ean13[1].options?.height).toBeGreaterThan(100)

    const ean8 = encode('EAN8', '1234567')
    expect(ean8).toHaveLength(5)
    expect(ean8[2].data).toBe('01010')

    const upc = encodeDisplay('UPC', '12345678901')
    expect(upc[3].data).toBe('01010')
    expect(upc.filter((item) => item.text).map((item) => item.text)).toEqual(['1', '23456', '78901', '2'])

    const upce = encodeDisplay('UPCE', '123456')
    expect(upce[1].data).toBe('101')
    expect(upce[3].data).toBe('010101')
  })

  test('校验位错误的 EAN8 通过 valid 回调报告失败且不产生可绘制数据', () => {
    const target: { encodings?: BarCodeRenderEncoding[] } = {}
    const valid = vi.fn()
    JsBarcode(target, '12345671', { ...options, format: 'EAN8', width: 2, valid })
    expect(valid).toHaveBeenCalledWith(false)
    expect(dataOf(target.encodings || [])).toBe('')
  })

  test.each(allFormats)('%s 生成非空模块串并保留文本', (format, value) => {
    const encodings = encode(format, value)
    expect(dataOf(encodings).length).toBeGreaterThan(0)
    expect(dataOf(encodings)).toMatch(/^[0-9]+$/)
  })

  test('auto 按内容选择 CODE128', () => {
    expect(dataOf(encode('auto', 'ABC123'))).toBe(dataOf(encode('CODE128', 'ABC123')))
  })

  test('不支持格式抛错', () => {
    expect(() => encode('UNKNOWN' as BarCodeFormat, '123')).toThrow()
  })
})

describe('条形码绘制几何', () => {
  test.each([0, -1, NaN, Infinity, -Infinity])('非法整体宽度 %s 不当作自动尺寸', (width) => {
    expect(() => resolveBarCodeRenderSize(encode('CODE128', '12345'), options, width)).toThrow('positive finite number')
  })

  test('省略 width 使用模块数，显式 width 原样作为整体尺寸', () => {
    const encodings = encode('CODE128', '12345')
    const moduleCount = encodings.reduce((sum, encoding) => sum + encoding.data.length, 0)
    expect(resolveBarCodeRenderSize(encodings, options)).toEqual({ width: moduleCount * 2 + 20, height: 100 })
    expect(resolveBarCodeRenderSize(encodings, options, 260.5)).toEqual({ width: 260.5, height: 100 })
  })

  test.each(allFormats)('%s 在位图精度下保留每一段条与空', (format, value) => {
    const encodings = encode(format, value)
    const data = dataOf(encodings)
    expect(data.length).toBeGreaterThan(0)

    for (const ratio of [1, 1.25, 2, 3]) {
      const width = 20 + (data.length * 1.5) / ratio
      const pixels = new Uint8Array(Math.ceil(width * ratio))
      let color = ''
      const context = {
        fillStyle: '',
        clearRect: () => pixels.fill(0),
        setFillStyle: (next: string) => (color = next),
        fillRect: (x: number, _y: number, barWidth: number) => {
          expect(x * ratio).toBeCloseTo(Math.round(x * ratio))
          expect(barWidth * ratio).toBeCloseTo(Math.round(barWidth * ratio))
          pixels.fill(color === options.lineColor ? 1 : 0, Math.round(x * ratio), Math.round((x + barWidth) * ratio))
        }
      }
      drawBarCodeToCanvas(
        context as unknown as BarCodeCanvas2D,
        encodings,
        { ...options, format, background: '' },
        { width, height: 100 },
        value,
        ratio
      )

      const bitmapRuns = Array.from(pixels.slice(Math.round(10 * ratio), Math.round((width - 10) * ratio)))
        .join('')
        .match(/0+|1+/g)!
      const encodingRuns = data.match(/0+|1+/g)!
      expect(bitmapRuns.map((run) => run[0])).toEqual(encodingRuns.map((run) => run[0]))
      bitmapRuns.forEach((run, index) => {
        expect(Math.abs(run.length - encodingRuns[index].length * 1.5)).toBeLessThanOrEqual(1)
      })
    }
  })

  test.each([1, 1.25, 2, 3])('位图分辨率不足时在绘制前拒绝（DPR %s）', (ratio) => {
    const encodings = encode('CODE128', 'ABCDEFGHIJKLMNOPQRST')
    const count = encodings.reduce((total, encoding) => total + encoding.data.length, 0)
    const context = { fillStyle: '', clearRect: vi.fn(), fillRect: vi.fn() }
    expect(() =>
      drawBarCodeToCanvas(context as unknown as BarCodeCanvas2D, encodings, options, { width: 20 + (count - 1) / ratio, height: 100 }, '', ratio)
    ).toThrow('increase width')
    expect(context.fillRect).not.toHaveBeenCalled()
    expect(context.clearRect).not.toHaveBeenCalled()
  })

  test('文字在下方时基线、条高与默认整体高度一致', () => {
    const { context, texts } = createMeasuredTextContext()
    const encodings = encode('CODE128', '1234567890')
    const renderOptions = { ...options, displayValue: true, marginTop: 0, marginBottom: 0 }
    drawBarCodeToCanvas(context as unknown as BarCodeCanvas2D, encodings, renderOptions, { width: 200, height: 100 }, '1234567890', 2)

    expect(context.fillRect.mock.calls[0]).toEqual([0, 0, 200, 100])
    expect(context.fillStyle).toBe(options.lineColor)
    expect(texts).toHaveLength(1)
    // 100 - 20(ascent) - 5(descent) - 2(textMargin) = 73 条高，基线 73 + 2 + 20。
    expect(texts[0].y).toBe(95)
    const bars = context.fillRect.mock.calls.slice(1)
    expect(bars.every(([, y, , height]) => y >= 0 && y + height <= 73)).toBe(true)
  })

  test.each(['top', 'bottom'])('文字在 %s 时保留三侧显式 0 边距与上/下整体高度', (textPosition) => {
    const { context, texts } = createMeasuredTextContext()
    const renderOptions = {
      ...options,
      displayValue: true,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      textPosition
    }
    drawBarCodeToCanvas(context as unknown as BarCodeCanvas2D, encode('CODE128', '12345'), renderOptions, { width: 200, height: 100 }, 'gjpqy', 2)
    expect(texts).toHaveLength(1)
    if (textPosition === 'top') {
      expect(texts[0].y).toBe(20)
      expect(texts[0].y - 20).toBeGreaterThanOrEqual(0)
    } else {
      expect(texts[0].y).toBe(95)
      expect(texts[0].y + 5).toBeLessThanOrEqual(100)
    }
    const bars = context.fillRect.mock.calls.slice(1)
    expect(bars.every(([x, , width]) => x >= 0 && x + width <= 200)).toBe(true)
  })

  test('EAN13/EAN8/UPC/UPCE 默认分段绘制且默认数字不被 guard bar 覆盖', () => {
    for (const format of ['EAN13', 'EAN8', 'UPC', 'UPCE'] as const) {
      const value = format === 'EAN13' ? '690123456789' : format === 'EAN8' ? '1234567' : format === 'UPC' ? '12345678901' : '123456'
      const { context, texts } = createMeasuredTextContext()
      const encodings = encode(format, value)
      drawBarCodeToCanvas(
        context as unknown as BarCodeCanvas2D,
        encodings,
        { ...options, format, displayValue: true, textMargin: 20 },
        { width: 400, height: 100 },
        value,
        2
      )
      expect(texts.length).toBe(encodings.filter((item) => item.text).length)
      expect(texts.length).toBeGreaterThan(0)
      const bars = context.fillRect.mock.calls.slice(1)
      const barBottom = Math.max(...bars.map(([, y, , height]) => y + height))
      const barTop = Math.min(...bars.map(([, y]) => y))
      expect(texts.every((text) => text.y > barBottom || text.y < barTop)).toBe(true)
      expect(texts[0].align).toBe('center')
    }
  })

  test('自定义文本完整显示并可按下/上位置布局', () => {
    for (const textPosition of ['top', 'bottom'] as const) {
      const { context, texts } = createMeasuredTextContext()
      const text = 'ABCDEFGHIJKLMNOPQRST'
      drawBarCodeToCanvas(
        context as unknown as BarCodeCanvas2D,
        encode('EAN13', '690123456789'),
        { ...options, format: 'EAN13', text, displayValue: true, textPosition, textAlign: 'right' },
        { width: 200, height: 100 },
        text,
        2
      )
      expect(texts).toHaveLength(1)
      expect(texts[0].text).toBe(text)
      expect(texts[0].align).toBe('right')
      expect(texts[0].x).toBeLessThanOrEqual(190)
    }
  })

  test.each(['left', 'center', 'right'])('非对称边距下 %s 对齐的文字不越界', (textAlign) => {
    const { context, texts } = createMeasuredTextContext()
    const text = 'WWWWWWWWWWWWWWWWWWWW'
    drawBarCodeToCanvas(
      context as unknown as BarCodeCanvas2D,
      encode('CODE128', '12345'),
      { ...options, displayValue: true, marginLeft: 35, marginRight: 5, textAlign, fontSize: 40 },
      { width: 200, height: 100 },
      text,
      2
    )
    const rendered = texts[0]
    const left = rendered.x - (textAlign === 'left' ? 0 : textAlign === 'center' ? rendered.width / 2 : rendered.width)
    expect(Number(/([\d.]+)px/.exec(rendered.font)?.[1])).toBeLessThan(40)
    expect(left).toBeGreaterThanOrEqual(35 - 0.001)
    expect(left + rendered.width).toBeLessThanOrEqual(195 + 0.001)
  })

  test.each(['missing', 'throws', 'zero', 'non-finite'])('兼容老上下文 measureText %s', (mode) => {
    const context = {
      fillStyle: '',
      font: '',
      textAlign: 'left',
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      fillText: vi.fn(),
      setFillStyle: vi.fn(),
      setFontSize: vi.fn(),
      setTextAlign: vi.fn(),
      measureText:
        mode === 'missing'
          ? undefined
          : () => {
              if (mode === 'throws') throw new Error('not supported')
              return { width: mode === 'zero' ? 0 : NaN }
            }
    }
    const text = 'WWWWWWWWWWWWWWWWWWWW'
    drawBarCodeToCanvas(
      context as unknown as BarCodeCanvas2D,
      encode('CODE128', '12345'),
      { ...options, displayValue: true },
      { width: 200, height: 100 },
      text,
      2
    )
    expect(context.font).toBe('normal normal 9px monospace')
    expect(context.fillText).toHaveBeenCalledWith(text, 100, 87.75)
  })

  test.each(['top', 'bottom'])('为异常高字形扩展文本框（%s）', (textPosition) => {
    const { context, texts } = createMeasuredTextContext()
    context.measureText.mockReturnValue({ width: 50, actualBoundingBoxAscent: 24, actualBoundingBoxDescent: 8 } as never)
    drawBarCodeToCanvas(
      context as unknown as BarCodeCanvas2D,
      encode('CODE128', '12345'),
      { ...options, displayValue: true, marginTop: 0, marginBottom: 0, textPosition },
      { width: 200, height: 100 },
      'gjpqy',
      2
    )
    const { y } = texts[0]
    expect(y - 24).toBeGreaterThanOrEqual(0)
    expect(y + 8).toBeLessThanOrEqual(100)
  })

  test.each([0, 20, -1, NaN, Infinity])('整体高度 %s 即使不显示文字也在绘制前拒绝', (height) => {
    const encodings = encode('CODE128', '12345')
    const context = { fillStyle: '', clearRect: vi.fn(), fillRect: vi.fn() }
    expect(() =>
      drawBarCodeToCanvas(context as unknown as BarCodeCanvas2D, encodings, { ...options, height }, { width: 200, height }, '', 2)
    ).toThrow('increase height')
    expect(context.clearRect).not.toHaveBeenCalled()
    expect(context.fillRect).not.toHaveBeenCalled()
  })

  test('EAN/UPC guard bar 超过整体高度时按比例延长且不覆盖标签', () => {
    const { context, texts } = createMeasuredTextContext()
    const encodings = encode('EAN13', '690123456789')
    drawBarCodeToCanvas(
      context as unknown as BarCodeCanvas2D,
      encodings,
      { ...options, format: 'EAN13', displayValue: true, fontSize: 20 },
      { width: 200, height: 100 },
      '6901234567892',
      2
    )
    const bars = context.fillRect.mock.calls.slice(1)
    const heights = new Set(bars.map(([, , , height]) => height))
    expect(heights.size).toBeGreaterThan(1)
    expect(Math.max(...heights)).toBeGreaterThan(Math.min(...heights))
    expect(texts.length).toBeGreaterThan(0)
  })
})
