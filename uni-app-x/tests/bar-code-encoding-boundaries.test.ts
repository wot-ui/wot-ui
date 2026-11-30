import { describe, expect, it, vi } from 'vitest'
import JsBarcode from '../uni_modules/wot-ui-x/components/wd-bar-code/barCode'
import type { BarCodeRenderEncoding } from '../uni_modules/wot-ui-x/components/wd-bar-code/barCodeRender'

function encode(format: string, value: string, options: Record<string, unknown> = {}) {
  const target: { encodings?: BarCodeRenderEncoding[] } = {}
  JsBarcode(target, value, { format, ...options })
  return target.encodings ?? []
}
const data = (items: BarCodeRenderEncoding[]) => items.map((item) => item.data).join('')

describe('BarCode 编码器拒绝非法输入', () => {
  it.each([
    ['CODE128', '中文'],
    ['CODE128A', 'abc'],
    ['CODE128B', '\x01'],
    ['CODE128C', '123'],
    ['EAN13', '123'],
    ['EAN8', '123'],
    ['EAN5', '12'],
    ['EAN2', '1'],
    ['UPC', '123'],
    ['UPCE', '123'],
    ['CODE39', '中文'],
    ['ITF14', '123'],
    ['ITF', '123'],
    ['MSI', 'X'],
    ['MSI10', 'X'],
    ['MSI11', 'X'],
    ['MSI1010', 'X'],
    ['MSI1110', 'X'],
    ['pharmacode', '2'],
    ['codabar', 'X'],
    ['CODE93', '中文'],
    ['CODE93FullASCII', '中文']
  ])('%s 非法值通过 valid(false) 拒绝，不生成条纹', (format, value) => {
    const valid = vi.fn()
    expect(data(encode(format, value, { valid }))).toBe('')
    expect(valid).toHaveBeenCalledWith(false)
  })
  it('未提供目标、未知码制和默认异常处理明确抛错', () => {
    expect(() => JsBarcode(undefined, '123')).toThrow('No element')
    expect(() => encode('EAN8', '123')).toThrow()
    expect(() => encode('MISSING', '123')).toThrow()
  })
})

describe('BarCode 编码参数与分段结构', () => {
  it('CODE39 mod43 校验结果等价于显式追加校验字符', () => {
    // CODE39 字符表中 A=10、B=11、C=12，和 33 对应 X。
    expect(data(encode('CODE39', 'ABC', { mod43: true }))).toBe(data(encode('CODE39', 'ABCX')))
  })
  it.each([
    ['EAN13', '690123456789'],
    ['EAN8', '1234567'],
    ['UPC', '12345678901'],
    ['UPCE', '123456']
  ])('%s flat 模式保留数据位并改变 guard 文本分段', (format, value) => {
    const normal = encode(format, value, { displayValue: false })
    const flat = encode(format, value, { flat: true, displayValue: false })
    expect(data(flat)).toMatch(/^[01]+$/)
    expect(flat.map((item) => item.text).join('')).not.toBe('')
    expect(data(flat)).toBe(data(normal))
  })
  it('链式编码保留两个独立值和显式静区，不合并校验位', () => {
    const target: { encodings?: BarCodeRenderEncoding[] } = {}
    JsBarcode(target).options({ width: 2 }).CODE128('1234', {}).blank(10).CODE39('ABC', {}).render()
    const items = target.encodings!
    expect(items.map((item) => item.text)).toEqual(['1234', '', 'ABC'])
    expect(items[1].data).toBe('0000000000')
    expect(items[0].data).toBe(data(encode('CODE128', '1234')))
    expect(items[2].data).toBe(data(encode('CODE39', 'ABC')))
  })
  it('CODE128 支持控制字符、数字/字母自动切换与 GS1 FNC1', () => {
    for (const value of ['\x01ABC', 'abc\x01ABC123456', '123456ABC789012', '\x7fABC', '\x00\x1f']) {
      const result = encode('CODE128', value)
      expect(data(result)).toMatch(/^[01]+$/)
      expect(data(result).endsWith('1100011101011')).toBe(true)
    }
    const plain = data(encode('CODE128', '123456'))
    const gs1 = data(encode('CODE128', '123456', { ean128: true }))
    expect(gs1).not.toBe(plain)
    expect(gs1.length).toBe(plain.length + 11)
  })
  it.each([
    ['EAN5', '51234'],
    ['EAN2', '12'],
    ['CODE93', 'ABC123'],
    ['CODE93FullASCII', 'a\x01'],
    ['GenericBarcode', '101100']
  ])('随包编码器 %s 生成稳定编码，独立于组件公开 format 范围', (format, value) => {
    const first = encode(format, value)
    expect(data(first)).toMatch(/^[01]+$/)
    expect(data(first).length).toBeGreaterThan(0)
    expect(data(encode(format, value))).toBe(data(first))
    expect(JsBarcode.getModule(format)).toBeTypeOf('function')
  })
  it.each(['123450', '123451', '123452', '123453', '123454', '123455'])('UPCE 六位输入 %s 可补校验位，破坏校验位后拒绝', (value) => {
    const result = encode('UPCE', value)
    const full = result.map((item) => item.text).join('')
    expect(full).toMatch(/^0[0-9]{7}$/)
    expect(data(encode('UPCE', full))).toBe(data(result))
    const invalid = full.slice(0, -1) + ((Number(full.at(-1)) + 1) % 10)
    const valid = vi.fn()
    expect(data(encode('UPCE', invalid, { valid }))).toBe('')
    expect(valid).toHaveBeenCalledWith(false)
  })
})
