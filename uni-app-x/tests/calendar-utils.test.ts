import { describe, expect, it } from 'vitest'
import {
  clampDate,
  compareDate,
  compareMonth,
  compareYear,
  formatDate,
  formatMonthTitle,
  formatYearTitle,
  getDateByDefaultTime,
  getDayByOffset,
  getDayOffset,
  getDefaultTime,
  getItemClass,
  getMonthByOffset,
  getMonthEndDay,
  getMonthOffset,
  getMonths,
  getNextDay,
  getPrevDay,
  getWeekLabel,
  getWeekNumber,
  getWeekRange,
  getYears,
  hasDateValue,
  isRange,
  isSameValue,
  normalizeFirstDayOfWeek,
  padZero,
  parseTimeText
} from '../uni_modules/wot-ui-x/components/wd-calendar-view/utils'

/** 本地时间构造，断言同样使用本地时间，避免 UTC 偏移。 */
const at = (year: number, month: number, date: number, hour = 0, minute = 0, second = 0) =>
  new Date(year, month - 1, date, hour, minute, second).getTime()

const dateText = (value: number) => {
  const date = new Date(value)
  return `${date.getFullYear()}-${padZero(date.getMonth() + 1)}-${padZero(date.getDate())}`
}

describe('CalendarView 纯日期工具（不依赖组件实例）', () => {
  it('闰年与月末：2 月天数、世纪闰年、月份越界回滚', () => {
    expect(getMonthEndDay(2024, 2)).toBe(29)
    expect(getMonthEndDay(2023, 2)).toBe(28)
    expect(getMonthEndDay(2000, 2)).toBe(29)
    expect(getMonthEndDay(1900, 2)).toBe(28)
    expect(getMonthEndDay(2024, 1)).toBe(31)
    expect(getMonthEndDay(2024, 4)).toBe(30)
    // month 越界由 Date 回滚：13 表示次年 1 月。
    expect(getMonthEndDay(2024, 13)).toBe(31)

    expect(dateText(getDayByOffset(at(2024, 2, 28), 1))).toBe('2024-02-29')
    expect(dateText(getDayByOffset(at(2024, 2, 29), 1))).toBe('2024-03-01')
    expect(dateText(getDayByOffset(at(2024, 12, 31), 1))).toBe('2025-01-01')
    expect(dateText(getPrevDay(at(2025, 1, 1)))).toBe('2024-12-31')
    expect(dateText(getNextDay(at(2024, 12, 31)))).toBe('2025-01-01')
  })

  it('null 与 0 不混同：0 是合法时间戳，null 表示无值', () => {
    expect(hasDateValue(0)).toBe(true)
    expect(hasDateValue(null)).toBe(false)
    expect(hasDateValue(undefined)).toBe(false)
    expect(hasDateValue(Number.NaN)).toBe(false)

    expect(compareDate(at(1970, 1, 1), 0)).toBe(0)
    expect(compareDate(at(1970, 1, 1), null)).toBe(-1)
    expect(compareDate(at(1970, 1, 1), undefined)).toBe(-1)
    expect(compareDate(at(2024, 6, 15), 0)).toBe(1)
    // 旧实现用 `date2 || ''`，会把 0 变成非法日期；这里固定为“更晚”。
    expect(compareDate(0, 0)).toBe(0)
  })

  it('compareDate / compareMonth / compareYear 逐级比较', () => {
    expect(compareDate(at(2024, 6, 15), at(2024, 6, 15, 23, 59))).toBe(0)
    expect(compareDate(at(2024, 6, 16), at(2024, 6, 15))).toBe(1)
    expect(compareDate(at(2024, 6, 14), at(2024, 6, 15))).toBe(-1)
    expect(compareDate(at(2024, 7, 1), at(2024, 6, 30))).toBe(1)
    expect(compareDate(at(2025, 1, 1), at(2024, 12, 31))).toBe(1)

    expect(compareMonth(at(2024, 6, 1), at(2024, 6, 30))).toBe(0)
    expect(compareMonth(at(2024, 7, 1), at(2024, 6, 30))).toBe(1)
    expect(compareMonth(at(2023, 12, 31), at(2024, 1, 1))).toBe(-1)

    expect(compareYear(at(2024, 12, 31), at(2024, 1, 1))).toBe(0)
    expect(compareYear(at(2025, 1, 1), at(2024, 12, 31))).toBe(1)
    expect(compareYear(at(2023, 12, 31), at(2024, 1, 1))).toBe(-1)
  })

  it('跨年周与不同周起始天：2026-01-01 所在周', () => {
    const newYear = at(2026, 1, 1)
    const sunday = getWeekRange(newYear, 0)
    expect(dateText(sunday[0])).toBe('2025-12-28')
    expect(dateText(sunday[1])).toBe('2026-01-03')

    const monday = getWeekRange(newYear, 1)
    expect(dateText(monday[0])).toBe('2025-12-29')
    expect(dateText(monday[1])).toBe('2026-01-04')

    const saturday = getWeekRange(newYear, 6)
    expect(dateText(saturday[0])).toBe('2025-12-27')
    expect(dateText(saturday[1])).toBe('2026-01-02')

    // 周起始天 >= 7 时旧实现会产生负余数，这里先归一化。
    expect(getWeekRange(newYear, 8)).toEqual(getWeekRange(newYear, 1))
    expect(normalizeFirstDayOfWeek(8)).toBe(1)
    expect(normalizeFirstDayOfWeek(-1)).toBe(0)

    // ISO 周数：跨年周仍归属上一年最后一周。
    expect(getWeekNumber(at(2026, 1, 1))).toBe(1)
    expect(getWeekNumber(at(2025, 12, 29))).toBe(1)
    expect(getWeekNumber(at(2025, 12, 28))).toBe(52)
  })

  it('getWeekLabel 轮转并支持越界下标', () => {
    expect(getWeekLabel(0)).toBe('日')
    expect(getWeekLabel(1)).toBe('一')
    expect(getWeekLabel(6)).toBe('六')
    expect(getWeekLabel(7)).toBe('日')
    expect(getWeekLabel(13)).toBe('六')
    expect(getWeekLabel(-1)).toBe('六')
  })

  it('getMonths / getYears 含首尾且跨年', () => {
    const months = getMonths(at(2023, 11, 15), at(2024, 2, 3))
    expect(months.map(dateText)).toEqual(['2023-11-01', '2023-12-01', '2024-01-01', '2024-02-01'])

    const years = getYears(at(2023, 6, 1), at(2025, 1, 31))
    expect(years.map((item) => new Date(item).getFullYear())).toEqual([2023, 2024, 2025])

    expect(getMonths(at(2024, 3, 1), at(2024, 2, 1))).toEqual([])
    expect(getYears(at(2024, 3, 1), at(2024, 2, 1))).toEqual([])
  })

  it('getDayOffset 按日历日计算，月末/闰日/跨年一致', () => {
    expect(getDayOffset(at(2024, 6, 15), at(2024, 6, 15))).toBe(1)
    expect(getDayOffset(at(2024, 6, 17), at(2024, 6, 15))).toBe(3)
    expect(getDayOffset(at(2024, 3, 1), at(2024, 2, 28))).toBe(3)
    expect(getDayOffset(at(2024, 3, 1), at(2024, 2, 29))).toBe(2)
    expect(getDayOffset(at(2025, 1, 1), at(2024, 12, 31))).toBe(2)
    // 两端带不同时刻仍是同一日历日。
    expect(getDayOffset(at(2024, 6, 15, 23, 59, 59), at(2024, 6, 15, 0, 0, 1))).toBe(1)
  })

  it('getMonthOffset / getMonthByOffset / clampDate', () => {
    expect(getMonthOffset(at(2024, 3, 1), at(2024, 3, 31))).toBe(1)
    expect(getMonthOffset(at(2024, 5, 1), at(2024, 3, 1))).toBe(3)
    expect(getMonthOffset(at(2025, 1, 1), at(2024, 12, 1))).toBe(2)

    // 保留旧语义：1 月 31 日加一个月按 Date 回滚（2024 年 2 月没有 31 日，落到 3 月 2 日）。
    expect(dateText(getMonthByOffset(at(2024, 1, 31), 1))).toBe('2024-03-02')
    expect(getMonthOffset(getMonthByOffset(at(2024, 1, 31), 1), at(2024, 1, 31))).toBe(3)

    expect(clampDate(at(2024, 1, 1), at(2024, 2, 1), at(2024, 12, 1))).toBe(at(2024, 2, 1))
    expect(clampDate(at(2024, 6, 1), at(2024, 2, 1), at(2024, 12, 1))).toBe(at(2024, 6, 1))
    expect(clampDate(at(2025, 1, 1), at(2024, 2, 1), at(2024, 12, 1))).toBe(at(2024, 12, 1))
  })

  it('默认时间解析：缺省秒按 0，数组分别用于开始/结束', () => {
    expect(parseTimeText('08:30:15')).toEqual([8, 30, 15])
    expect(parseTimeText('08:30')).toEqual([8, 30, 0])
    expect(parseTimeText('')).toEqual([0, 0, 0])
    expect(parseTimeText('aa:bb')).toEqual([0, 0, 0])

    expect(getDefaultTime('08:30:15')).toEqual([
      [8, 30, 15],
      [8, 30, 15]
    ])
    expect(getDefaultTime(['08:00:00', '18:30'])).toEqual([
      [8, 0, 0],
      [18, 30, 0]
    ])
    expect(getDefaultTime(null)).toEqual([
      [0, 0, 0],
      [0, 0, 0]
    ])

    expect(getDateByDefaultTime(at(2024, 6, 15), [8, 30, 15])).toBe(at(2024, 6, 15, 8, 30, 15))
    // 闰日仍按日历日保留。
    expect(getDateByDefaultTime(at(2024, 2, 29), [23, 59, 59])).toBe(at(2024, 2, 29, 23, 59, 59))
  })

  it('formatDate / 标题格式 / isRange', () => {
    expect(formatDate(at(2024, 2, 29, 8, 5, 9), 'YYYY-MM-DD HH:mm:ss')).toBe('2024-02-29 08:05:09')
    expect(formatDate(at(2024, 2, 9), 'YY年M月D日')).toBe('24年2月9日')
    expect(formatDate(new Date(Number.NaN), 'YYYY')).toBe('Invalid Date')
    expect(formatMonthTitle(at(2024, 6, 15))).toBe('2024年6月')
    expect(formatYearTitle(at(2024, 6, 15))).toBe('2024年')

    expect(isRange('daterange')).toBe(true)
    expect(isRange('monthrange')).toBe(true)
    expect(isRange('date')).toBe(false)
    expect(isRange('dates')).toBe(false)
  })

  it('getItemClass 与 isSameValue 不把 0 当作空值', () => {
    expect(getItemClass('start', [at(2024, 6, 15), null], 'daterange')).toBe('is-start is-without-end')
    expect(getItemClass('start', [at(2024, 6, 15), at(2024, 6, 16)], 'daterange')).toBe('is-start')
    // 结束时间戳 0 是合法值，不应出现 is-without-end。
    expect(getItemClass('start', [at(2024, 6, 15), 0], 'daterange')).toBe('is-start')
    expect(getItemClass('', null, 'date')).toBe('is-')
    expect(getItemClass('selected', at(2024, 6, 15), 'date')).toBe('is-selected')

    expect(isSameValue([1, null], [1, null])).toBe(true)
    expect(isSameValue([1, null], [1, 0])).toBe(false)
    expect(isSameValue(0, 0)).toBe(true)
    expect(isSameValue(null, 0)).toBe(false)
  })
})
