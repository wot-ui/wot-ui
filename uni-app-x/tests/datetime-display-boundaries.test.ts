import { describe, expect, it } from 'vitest'
import {
  defaultDisplayFormat,
  getDefaultInnerValue,
  getPickerSelectedItems,
  isSameDatetimeValue,
  type DatetimeDisplayOptions
} from '../uni_modules/wot-ui-x/components/wd-datetime-picker/display'
import { isOutOfBoundary } from '../uni_modules/wot-ui-x/components/wd-datetime-picker/range'

const options: DatetimeDisplayOptions = {
  type: 'datetime',
  useSecond: false,
  valueKey: 'value',
  labelKey: 'label',
  minDate: new Date(2024, 1, 29, 8, 5, 6).getTime(),
  maxDate: new Date(2024, 2, 1, 18, 30, 45).getTime()
}
const items = ['2024', '02', '29', '08', '05', '06'].map((label) => ({ label }))

describe('日期展示与范围边界', () => {
  it.each([
    ['year', false, '2024'],
    ['year-month', false, '2024-02'],
    ['date', false, '2024-02-29'],
    ['datetime', false, '2024-02-29 08:05'],
    ['datetime', true, '2024-02-29 08:05:06']
  ] as const)('%s 秒开关 %s 的标签不遗漏日期或混入多余列', (type, useSecond, expected) => {
    expect(defaultDisplayFormat(items, { ...options, type, useSecond })).toBe(expected)
  })

  it('时间模式支持秒；缺少秒列时安全展示，随后完整列可正常回填', () => {
    const time = { ...options, type: 'time' as const, useSecond: true }
    const selected = getPickerSelectedItems('08:05:06', time)
    expect(defaultDisplayFormat(selected, time)).toBe('08:05:06')
    expect(defaultDisplayFormat(selected.slice(0, 2), time)).toBe('08:05:')
    expect(defaultDisplayFormat(selected, { ...time, useSecond: false })).toBe('08:05')
    expect(defaultDisplayFormat([], time)).toBe('')
  })

  it('区间缺省端使用各自边界；非区间空值保持为空供滚轮纠正', () => {
    expect(getDefaultInnerValue(options, [], true, false)).toBe(options.minDate)
    expect(getDefaultInnerValue(options, [], true, true)).toBe(options.maxDate)
    expect(getDefaultInnerValue(options, [0], true, false)).toBe(0)
    expect(getDefaultInnerValue(options, undefined, false, false)).toBe('')
    expect(getDefaultInnerValue(options, 0, false, false)).toBe(0)
    const time = { ...options, type: 'time' as const }
    expect(getDefaultInnerValue(time, undefined, true, false)).toBe('08:05')
    expect(getDefaultInnerValue(time, undefined, true, true)).toBe('18:30')
  })

  it('自定义选项 key、formatter 和区间标签可组合，不修改选中项', () => {
    const custom: DatetimeDisplayOptions = { ...options, valueKey: 'id', labelKey: 'text', formatter: (type, value) => `${type}:${value}` }
    const selected = getPickerSelectedItems(options.minDate, custom)
    expect(selected[0]).toEqual({ id: 2024, text: 'year:2024' })
    expect(selected[2]).toEqual({ id: 29, text: 'date:29' })
    const formatted = { ...custom, displayFormatTabLabel: () => '闰日' }
    expect(defaultDisplayFormat(selected, formatted, true)).toBe('闰日')
    expect(defaultDisplayFormat(selected, formatted, false)).toBe('year:2024-month:02-date:29 hour:08:minute:05')
    expect(getPickerSelectedItems('', custom)).toEqual([])
  })

  it('区间比较识别标量/数组、长度和顺序变化，重复值不误判为更新', () => {
    expect(isSameDatetimeValue(undefined, undefined)).toBe(true)
    expect(isSameDatetimeValue(0, [0])).toBe(false)
    expect(isSameDatetimeValue([0], [0, 1])).toBe(false)
    expect(isSameDatetimeValue([0, 1], [1, 0])).toBe(false)
    expect(isSameDatetimeValue([0, 1], [0, 1])).toBe(true)
  })

  it('无对应列不会错误拦截；仅当前置日期相等时约束该列', () => {
    expect(isOutOfBoundary(true, ['year', 'month'], undefined, 12, [2024, 12], [2024, 2])).toBe(false)
    expect(isOutOfBoundary(true, ['year', 'month'], 'second', 59, [2024, 12], [2024, 2])).toBe(false)
    expect(isOutOfBoundary(true, ['year', 'month'], 'month', 12, [2023, 12], [2024, 2])).toBe(false)
    expect(isOutOfBoundary(true, ['year', 'month'], 'month', 3, [2024, 3], [2024, 2])).toBe(true)
    expect(isOutOfBoundary(false, ['year', 'month'], 'month', 1, [2024, 1], [2024, 2])).toBe(true)
  })
})
