import { describe, expect, it } from 'vitest'
import {
  MAX_PRECISION,
  addStepRaw,
  addStepValue,
  cleanInputValue,
  clampValue,
  createNumberRules,
  decimalPrecision,
  formatDisplayValue,
  formatValue,
  isIntermediateValue,
  normalizeValue,
  roundToPrecision,
  snapToStep,
  toNumber
} from '../uni_modules/wot-ui-x/components/wd-input-number/number-value'

const rules = (input: Parameters<typeof createNumberRules>[0] = {}) =>
  createNumberRules({ min: 1, max: Number.MAX_SAFE_INTEGER, step: 1, precision: 0, ...input })

describe('InputNumber 数值规则归一化', () => {
  it('非法 step / precision / min>max 有确定性回退，不产生 NaN', () => {
    expect(rules({ step: 0 }).step).toBe(1)
    expect(rules({ step: -2 }).step).toBe(1)
    expect(rules({ step: Number.NaN }).step).toBe(1)
    expect(rules({ precision: -1 }).precision).toBe(0)
    expect(rules({ precision: 1.5 }).precision).toBe(1)
    expect(rules({ precision: Number.NaN }).precision).toBe(0)
    expect(rules({ precision: Number.POSITIVE_INFINITY }).precision).toBe(0)
    expect(rules({ precision: 1000 }).precision).toBe(MAX_PRECISION)
    const collapsed = rules({ min: 10, max: 3 })
    expect(collapsed.min).toBe(10)
    expect(collapsed.max).toBe(10)
    expect(toNumber(5, collapsed)).toBe(10)
    const badMin = rules({ min: Number.NaN })
    expect(badMin.min).toBe(1)
    expect(Number.isFinite(toNumber('abc', badMin))).toBe(true)
  })

  it('空值语义：默认回退 min，allowNull 返回 NaN', () => {
    expect(toNumber('', rules({ min: 3 }))).toBe(3)
    expect(toNumber(undefined, rules({ min: 3 }))).toBe(3)
    expect(toNumber(null, rules({ min: 3 }))).toBe(3)
    expect(Number.isNaN(toNumber('', rules({ allowNull: true })))).toBe(true)
    expect(formatValue('', rules({ allowNull: true }))).toBe('')
  })

  it('中间态字符串按旧规则补全后解析', () => {
    expect(toNumber('1.', rules())).toBe(1)
    expect(toNumber('.5', rules({ min: 0, precision: 1 }))).toBe(0.5)
    expect(toNumber('-.5', rules({ min: -10, precision: 1 }))).toBe(-0.5)
    expect(toNumber('-', rules({ min: 3 }))).toBe(3)
    expect(toNumber('1e3', rules({ min: 0, max: 10000 }))).toBe(1000)
    // 非有限值回退 min，不把 Infinity 传给父级。
    expect(toNumber('Infinity', rules({ min: 3 }))).toBe(3)
    expect(toNumber('abc', rules({ min: 3 }))).toBe(3)
    expect(Number.isFinite(toNumber('1e999', rules({ min: 3 })))).toBe(true)
  })
})

describe('InputNumber 精度与显示', () => {
  it('precision=0 显示 number；precision>0 显示定点字符串', () => {
    expect(formatValue(1, rules())).toBe(1)
    expect(formatValue('1.6', rules())).toBe(2)
    expect(formatValue(1, rules({ precision: 2 }))).toBe('1.00')
    expect(formatValue('1.2', rules({ precision: 1 }))).toBe('1.2')
    expect(formatValue(1.25, rules({ precision: 1 }))).toBe('1.3')
  })

  it('updateOnInit=false 的显示格式化不做边界/步进修正', () => {
    expect(formatDisplayValue(1, rules({ min: 3, max: 15, step: 2, stepStrictly: true }))).toBe(1)
    expect(formatDisplayValue('', rules({ min: 5 }))).toBe(5)
    expect(formatDisplayValue('abc', rules({ min: 5 }))).toBe(5)
    expect(formatDisplayValue(1, rules({ precision: 2 }))).toBe('1.00')
  })

  it('极端精度不抛 toFixed RangeError，结果仍是有限数', () => {
    expect(() => formatValue(9e307, rules({ precision: 100 }))).not.toThrow()
    expect(Number.isFinite(roundToPrecision(9e307, 100))).toBe(true)
    expect(roundToPrecision(1.2345, 2)).toBe(1.23)
    expect(roundToPrecision(1.2, 0)).toBe(1)
    expect(roundToPrecision(0.1 + 0.2, 1)).toBe(0.3)
  })

  it('科学计数法的小数位也能识别', () => {
    expect(decimalPrecision(1e-7)).toBe(7)
    expect(decimalPrecision(1.2e-7)).toBe(8)
    expect(decimalPrecision(2)).toBe(0)
    expect(decimalPrecision(0.001)).toBe(3)
  })
})

describe('InputNumber 严格步进网格与边界', () => {
  const strict = rules({ min: 3, max: 15, step: 2, stepStrictly: true })

  it('网格是 0 的倍数，不是从 min 开始：有效点为 4..14', () => {
    expect(toNumber(1, strict)).toBe(4)
    expect(toNumber(2, strict)).toBe(4)
    expect(toNumber(4, strict)).toBe(4)
    expect(toNumber(6, strict)).toBe(6)
    expect(toNumber(14, strict)).toBe(14)
    expect(toNumber(15, strict)).toBe(14)
    expect(toNumber(17, strict)).toBe(14)
    // 旧实现用 Math.round(5 / 2) * 2 得 6；旧 Demo 文案写 4，两者本身不一致。
    // 本轮保持旧实现，差异记录在 03-handoff.md。
    expect(toNumber(5, strict)).toBe(6)
  })

  it('步进按钮按原始加减判断边界，不会把待减的值吸附回当前网格', () => {
    expect(addStepRaw(4, -2, strict)).toBe(2)
    expect(addStepRaw(4, 2, strict)).toBe(6)
    expect(addStepRaw(14, 2, strict)).toBe(16)
    expect(addStepValue(4, -2, strict)).toBe(4)
  })

  it('没有合法严格网格时降级为确定性边界收敛', () => {
    const noGrid = rules({ min: 3, max: 3.5, step: 2, stepStrictly: true, precision: 1 })
    expect(snapToStep(4, noGrid)).toBeNull()
    expect(normalizeValue(1, noGrid)).toBe(3)
    expect(normalizeValue(9, noGrid)).toBe(3.5)
  })

  it('精度与步进组合不累积浮点误差', () => {
    const decimalRules = rules({ min: 0, max: 10, step: 0.1, precision: 1 })
    let value = 0
    for (let index = 0; index < 10; index++) value = addStepValue(value, 0.1, decimalRules)
    expect(value).toBe(1)
    expect(formatValue(value, decimalRules)).toBe('1.0')
    expect(addStepValue(1.2, 0.1, decimalRules)).toBe(1.3)
    expect(addStepValue(1.3, -0.1, decimalRules)).toBe(1.2)
    expect(addStepValue(0.7, 0.1, decimalRules)).toBe(0.8)
  })

  it('普通边界限制后仍应用精度', () => {
    const bounded = rules({ min: 0.1, max: 0.9, step: 0.1, precision: 1 })
    expect(normalizeValue(0, bounded)).toBe(0.1)
    expect(normalizeValue(1, bounded)).toBe(0.9)
    expect(clampValue(Number.NaN, 2, 5)).toBe(2)
  })
})

describe('InputNumber 输入清理与中间态', () => {
  it('过滤非法字符、合并小数点、负号只保留在最前', () => {
    expect(cleanInputValue('abc123def', 0)).toBe('123')
    expect(cleanInputValue('1.2.3', 2)).toBe('1.23')
    expect(cleanInputValue('1.5', 0)).toBe('1')
    expect(cleanInputValue('--5', 0)).toBe('-5')
    expect(cleanInputValue('5-', 0)).toBe('5')
    expect(cleanInputValue('.5', 2)).toBe('0.5')
    expect(cleanInputValue('-.5', 2)).toBe('-0.5')
  })

  it('临时空串、小数点和负号不被一次输入吃掉', () => {
    expect(cleanInputValue('-', 0)).toBe('-')
    expect(cleanInputValue('.', 0)).toBe('.')
    expect(cleanInputValue('-.', 0)).toBe('-.')
    expect(isIntermediateValue('-', 0)).toBe(true)
    expect(isIntermediateValue('.', 0)).toBe(true)
    expect(isIntermediateValue('-.', 0)).toBe(true)
    expect(isIntermediateValue('1.', 0)).toBe(true)
    expect(isIntermediateValue('1.', 2)).toBe(true)
    expect(isIntermediateValue('12', 2)).toBe(true)
    expect(isIntermediateValue('12', 0)).toBe(false)
    expect(isIntermediateValue('1.2', 2)).toBe(false)
    expect(isIntermediateValue('', 0)).toBe(false)
  })
})
