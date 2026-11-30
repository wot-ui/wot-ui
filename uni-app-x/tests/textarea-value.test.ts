import { describe, expect, it } from 'vitest'
import { countTextareaCodePoints, formatTextareaValue, toTextareaText } from '../uni_modules/wot-ui-x/components/wd-textarea/textarea-value'

describe('Textarea 纯格式化：旧门槛、UTF-16 预算与码点计数', () => {
  it('空值归一为空串，数字 0 与布尔值按字符串保留', () => {
    expect(toTextareaText(null)).toBe('')
    expect(toTextareaText(undefined)).toBe('')
    expect(toTextareaText(0)).toBe('0')
    expect(toTextareaText('')).toBe('')
    expect(toTextareaText(false)).toBe('false')
  })

  it('只有 showWordLimit 且 maxlength 为合法非负值时才截断', () => {
    expect(formatTextareaValue('abcd', 2, false)).toEqual({ value: 'abcd', truncated: false })
    expect(formatTextareaValue('abcd', -1, true)).toEqual({ value: 'abcd', truncated: false })
    // 非法负数按不限制处理，不沿用 substring 的负索引意外行为。
    expect(formatTextareaValue('abcd', -2, true)).toEqual({ value: 'abcd', truncated: false })
    expect(formatTextareaValue('abcd', 4, true)).toEqual({ value: 'abcd', truncated: false })
    expect(formatTextareaValue('abcd', 2, true)).toEqual({ value: 'ab', truncated: true })
    expect(formatTextareaValue('', 0, true)).toEqual({ value: '', truncated: false })
    expect(formatTextareaValue('abc', 0, true)).toEqual({ value: '', truncated: true })
  })

  it.each([
    { maxlength: 1, value: '😀', expected: '', truncated: true },
    { maxlength: 2, value: '😀', expected: '😀', truncated: false },
    { maxlength: 2, value: 'A😀B', expected: 'A', truncated: true },
    { maxlength: 3, value: 'A😀B', expected: 'A😀', truncated: true },
    { maxlength: 3, value: '😀😀', expected: '😀', truncated: true },
    { maxlength: 3, value: 'abc', expected: 'abc', truncated: false }
  ])('maxlength=$maxlength 时 $value 不留下半个代理项', ({ maxlength, value, expected, truncated }) => {
    expect(formatTextareaValue(value, maxlength, true)).toEqual({ value: expected, truncated })
  })

  it('组合字符与 ZWJ 仍按 UTF-16 预算截断，不冒充字素簇限长', () => {
    expect(formatTextareaValue('e\u0301', 1, true)).toEqual({ value: 'e', truncated: true })
    const family = '👨\u200d👩\u200d👧'
    expect(formatTextareaValue(family, 8, true)).toEqual({ value: family, truncated: false })
    expect(formatTextareaValue(family, 6, true)).toEqual({ value: '👨\u200d👩\u200d', truncated: true })
  })

  it('不清洗原值已有的孤立代理项，只避免在预算点新切开完整代理对', () => {
    expect(formatTextareaValue('A\ud83dB', 2, true)).toEqual({ value: 'A\ud83d', truncated: true })
    expect(formatTextareaValue('A\ud83dB', 1, true)).toEqual({ value: 'A', truncated: true })
  })

  it('码点计数与 UTF-16 预算分开：emoji、组合字符、孤立代理项', () => {
    expect(countTextareaCodePoints('A😀中')).toBe(3)
    expect(countTextareaCodePoints('👨\u200d👩\u200d👧')).toBe(5)
    expect(countTextareaCodePoints('e\u0301')).toBe(2)
    expect(countTextareaCodePoints('A\ud83d')).toBe(2)
    expect(countTextareaCodePoints('')).toBe(0)
  })

  it('数字绑定值按字符串参与预算，不产生 number 回写', () => {
    expect(formatTextareaValue(12345, 3, true)).toEqual({ value: '123', truncated: true })
    expect(formatTextareaValue(0, 0, true)).toEqual({ value: '', truncated: true })
  })
})
