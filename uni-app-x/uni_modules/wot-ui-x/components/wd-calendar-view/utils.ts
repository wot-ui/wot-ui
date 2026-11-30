import type { CalendarDayType, CalendarType } from './types'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('calendar-view')

/**
 * 纯日期工具，从旧 `wd-calendar-view/utils.ts` 移植。
 *
 * 与旧实现的差异（均为缺陷或兼容性修正，正常日期结果一致）：
 * - `compareDate` 把 `null` / `undefined` 当作“无值”，不再通过 `date2 || ''` 把合法时间戳 `0`
 *   折叠成非法日期。
 * - `getDayOffset` 按本地日历日计算，不再用固定 24 小时毫秒差，跨夏令时日期不会少算/多算一天。
 * - `getDayByOffset` / `getWeekRange` 等仍使用本地日历字段，不做 UTC 转换。
 */

/** 星期文案；顺序固定周日到周六，通过 `getWeekLabel` 轮转。 */
const WEEK_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const ONE_DAY_MS = 24 * 60 * 60 * 1000

/**
 * 时间戳是否为有效值。`0` 是合法时间戳，只有 `null` / `undefined` / `NaN` 视为无值。
 */
export function hasDateValue(value: number | null | undefined): value is number {
  return typeof value === 'number' && !Number.isNaN(value)
}

/**
 * 轻量日期格式化，行为与旧 `common/formatDate` 一致。
 *
 * 支持 token：YYYY / YY / MM / M / DD / D / HH / H / mm / m / ss / s。
 */
export function formatDate(date: number | Date, format: string): string {
  const value = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(value.getTime())) return 'Invalid Date'

  const year = value.getFullYear()
  const month = value.getMonth() + 1
  const day = value.getDate()
  const hours = value.getHours()
  const minutes = value.getMinutes()
  const seconds = value.getSeconds()

  const tokens: Record<string, string> = {
    YYYY: String(year),
    YY: String(year).slice(-2),
    MM: String(month).padStart(2, '0'),
    M: String(month),
    DD: String(day).padStart(2, '0'),
    D: String(day),
    HH: String(hours).padStart(2, '0'),
    H: String(hours),
    mm: String(minutes).padStart(2, '0'),
    m: String(minutes),
    ss: String(seconds).padStart(2, '0'),
    s: String(seconds)
  }

  return format.replace(/YYYY|YY|MM|M|DD|D|HH|H|mm|m|ss|s/g, (match) => tokens[match] || match)
}

/**
 * 比较两个时间的日期部分。
 *
 * @returns 0 相等；1 前者更晚；-1 前者更早或后者无值
 */
export function compareDate(date1: number, date2: number | null | undefined): number {
  if (!hasDateValue(date2)) return -1

  const value1 = new Date(date1)
  const value2 = new Date(date2)
  if (Number.isNaN(value1.getTime()) || Number.isNaN(value2.getTime())) return -1

  const year1 = value1.getFullYear()
  const year2 = value2.getFullYear()
  if (year1 !== year2) return year1 > year2 ? 1 : -1

  const month1 = value1.getMonth()
  const month2 = value2.getMonth()
  if (month1 !== month2) return month1 > month2 ? 1 : -1

  const day1 = value1.getDate()
  const day2 = value2.getDate()
  return day1 === day2 ? 0 : day1 > day2 ? 1 : -1
}

/** 是否为范围类型。与旧实现一致，按类型名包含 `range` 判断。 */
export function isRange(type: CalendarType): boolean {
  return type.indexOf('range') > -1
}

/** 比较两个日期所属月份。 */
export function compareMonth(date1: number, date2: number): number {
  const value1 = new Date(date1)
  const value2 = new Date(date2)
  if (Number.isNaN(value1.getTime()) || Number.isNaN(value2.getTime())) return -1

  const year1 = value1.getFullYear()
  const year2 = value2.getFullYear()
  if (year1 !== year2) return year1 > year2 ? 1 : -1

  const month1 = value1.getMonth()
  const month2 = value2.getMonth()
  return month1 === month2 ? 0 : month1 > month2 ? 1 : -1
}

/** 比较两个日期所属年份。 */
export function compareYear(date1: number, date2: number): number {
  const year1 = new Date(date1).getFullYear()
  const year2 = new Date(date2).getFullYear()
  return year1 === year2 ? 0 : year1 > year2 ? 1 : -1
}

/**
 * 获取某年某月的天数。`month` 从 1 开始，允许越界（如 13 表示次年 1 月）。
 * 闰年、月末由 `Date` 自行回滚，不写死月份天数。
 */
export function getMonthEndDay(year: number, month: number): number {
  return 32 - new Date(year, month - 1, 32).getDate()
}

/** 格式化为 `YYYY年M月`。 */
export function formatMonthTitle(date: number): string {
  return formatDate(date, translate('monthTitle'))
}

/** 格式化为 `YYYY年`。 */
export function formatYearTitle(date: number): string {
  return formatDate(date, translate('yearTitle'))
}

/** 取星期文案；`index` 允许 >= 7 或负数，按 7 取模。 */
export function getWeekLabel(index: number): string {
  const normalized = ((index % 7) + 7) % 7
  return translate('weeks.' + WEEK_KEYS[normalized])
}

/** 根据最小/最大日期生成月份首日时间戳数组（含首尾月份）。 */
export function getMonths(minDate: number, maxDate: number): number[] {
  if (minDate > maxDate) return []

  const months: number[] = []
  const month = new Date(minDate)
  month.setDate(1)
  month.setHours(0, 0, 0, 0)

  while (compareMonth(month.getTime(), maxDate) < 1) {
    months.push(month.getTime())
    month.setMonth(month.getMonth() + 1)
  }
  return months
}

/** 根据最小/最大日期生成年份首日时间戳数组（含首尾年份）。 */
export function getYears(minDate: number, maxDate: number): number[] {
  if (minDate > maxDate) return []

  const years: number[] = []
  const year = new Date(minDate)
  year.setMonth(0)
  year.setDate(1)
  year.setHours(0, 0, 0, 0)

  while (compareYear(year.getTime(), maxDate) < 1) {
    years.push(year.getTime())
    year.setFullYear(year.getFullYear() + 1)
  }
  return years
}

/** 归一化周起始天到 0-6；与旧实现一致，>=7 时对 7 取模。 */
export function normalizeFirstDayOfWeek(firstDayOfWeek: number): number {
  if (firstDayOfWeek >= 7) return firstDayOfWeek % 7
  if (firstDayOfWeek < 0) return 0
  return firstDayOfWeek
}

/**
 * 获取日期所在周的第一天和最后一天（本地日历日，00:00:00）。
 *
 * 跨年周同样按日历日推进，例如 2026-01-01 所在周从 2025-12-28（周日）开始。
 */
export function getWeekRange(date: number, firstDayOfWeek: number): [number, number] {
  const start = normalizeFirstDayOfWeek(firstDayOfWeek)
  const value = new Date(date)
  value.setHours(0, 0, 0, 0)

  const year = value.getFullYear()
  const month = value.getMonth()
  const day = value.getDate()
  const week = value.getDay()
  const offset = (7 + week - start) % 7

  return [new Date(year, month, day - offset).getTime(), new Date(year, month, day - offset + 6).getTime()]
}

/** 日期时间戳对应的本地日历日序号（以 UTC 承载本地年月日，避免夏令时干扰）。 */
function calendarDayNumber(date: number): number {
  const value = new Date(date)
  return Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / ONE_DAY_MS
}

/**
 * 获取两个日期之间的日历天数偏移（含首尾，同一天为 1）。
 *
 * 旧实现用固定 24 小时毫秒差；跨夏令时会出现 23/25 小时的一天，导致最大范围判断偏差。
 */
export function getDayOffset(date1: number, date2: number): number {
  return Math.round(calendarDayNumber(date1) - calendarDayNumber(date2)) + 1
}

/** 按本地日历日增减指定天数，保留时分秒。 */
export function getDayByOffset(date: number, offset: number): number {
  const value = new Date(date)
  value.setDate(value.getDate() + offset)
  return value.getTime()
}

/** 前一天。 */
export function getPrevDay(date: number): number {
  return getDayByOffset(date, -1)
}

/** 后一天。 */
export function getNextDay(date: number): number {
  return getDayByOffset(date, 1)
}

/** 获取月份偏移量（含首尾，同月为 1）。 */
export function getMonthOffset(date1: number, date2: number): number {
  const value1 = new Date(date1)
  const value2 = new Date(date2)
  return (value1.getFullYear() - value2.getFullYear()) * 12 + value1.getMonth() - value2.getMonth() + 1
}

/**
 * 按本地日历月份增减，月末自动回滚。
 *
 * 保留旧语义：`setMonth` 直接推进，1 月 31 日加一月落到 3 月 3 日（2 月没有 31 日）。
 */
export function getMonthByOffset(date: number, offset: number): number {
  const value = new Date(date)
  value.setMonth(value.getMonth() + offset)
  return value.getTime()
}

/** 把 `HH:mm(:ss)` 解析成 `[时, 分, 秒]`；缺省或非法位按 0 处理，避免旧实现得到 NaN 日期。 */
export function parseTimeText(text: string): number[] {
  const parts = `${text || ''}`.split(':')
  const read = (index: number): number => {
    const value = Number.parseInt(parts[index], 10)
    return Number.isFinite(value) ? value : 0
  }
  return [read(0), read(1), read(2)]
}

/**
 * 获取默认时间，格式化为二维数组 `[[时, 分, 秒], [时, 分, 秒]]`。
 *
 * 字符串表示开始与结束相同；数组分别取首尾，缺省项按 `00:00:00`。
 */
export function getDefaultTime(defaultTime: string | string[] | null | undefined): number[][] {
  if (Array.isArray(defaultTime)) {
    return [parseTimeText(defaultTime[0] || '00:00:00'), parseTimeText(defaultTime[1] || '00:00:00')]
  }
  const time = parseTimeText(defaultTime || '00:00:00')
  return [time, time]
}

/** 把日期设置为指定时分秒，返回新时间戳。 */
export function getDateByDefaultTime(date: number, defaultTime: number[]): number {
  const value = new Date(date)
  const [hour = 0, minute = 0, second = 0] = defaultTime
  value.setHours(hour, minute, second, 0)
  return value.getTime()
}

/** ISO 周数（周一为一周开始），与旧实现一致，使用本地日历日。 */
export function getWeekNumber(date: number | Date): number {
  const value = new Date(date)
  value.setHours(0, 0, 0, 0)
  value.setDate(value.getDate() + 3 - ((value.getDay() + 6) % 7))
  const week = new Date(value.getFullYear(), 0, 4)
  return 1 + Math.round(((value.getTime() - week.getTime()) / ONE_DAY_MS - 3 + ((week.getDay() + 6) % 7)) / 7)
}

/** 日期单元类名，与旧实现一致：`is-<type>`，范围未选满时追加 `is-without-end`。 */
export function getItemClass(monthType: CalendarDayType, value: number | null | (number | null)[], type: CalendarType): string {
  const classList = [`is-${monthType}`]
  if (isRange(type) && Array.isArray(value) && !hasDateValue(value[1])) classList.push('is-without-end')
  return classList.join(' ')
}

/** 两处选中值是否等价（数字逐个比较，数组按长度与参数比较）。 */
export function isSameValue(a: number | (number | null)[] | null | undefined, b: number | (number | null)[] | null | undefined): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    return a.every((item, index) => item === b[index])
  }
  return a === b
}

/** 把日期限制在 `[minDate, maxDate]` 内。 */
export function clampDate(date: number, minDate: number, maxDate: number): number {
  if (date < minDate) return minDate
  if (date > maxDate) return maxDate
  return date
}

/** 补零到两位。 */
export function padZero(value: number | string): string {
  return `${value}`.padStart(2, '0')
}
