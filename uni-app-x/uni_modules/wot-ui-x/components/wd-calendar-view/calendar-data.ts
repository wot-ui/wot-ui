import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue'
import type { CalendarFormatValue } from './types'
import { getMonthEndDay, hasDateValue } from './utils'

/** 本地日历日期键，不能以固定毫秒数划分跨夏令时的日期。 */
export function localDayKey(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function buildSelectedDays(value: CalendarFormatValue): Set<string> {
  const result = new Set<string>()
  if (Array.isArray(value)) {
    for (const date of value) if (hasDateValue(date)) result.add(localDayKey(date))
  }
  return result
}

const selectedDaysKey: InjectionKey<ComputedRef<Set<string>>> = Symbol('wd-calendar-selected-days')

/** 父面板每次值变更只构建一次；单独挂载月份时仍可正常工作。 */
export function useSelectedDays(value: () => CalendarFormatValue, owner = false): ComputedRef<Set<string>> {
  const inherited = inject(selectedDaysKey, null)
  if (!owner && inherited) return inherited
  const selected = computed(() => buildSelectedDays(value()))
  if (owner) provide(selectedDaysKey, selected)
  return selected
}

export function buildMonthDays(timestamp: number, offset: number) {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = date.getMonth()
  const count = getMonthEndDay(year, month + 1)
  const lastRow = Math.floor((offset + count - 1) / 7)
  return Array.from({ length: count }, (_, index) => ({
    date: new Date(year, month, index + 1).getTime(),
    day: index + 1,
    row: Math.floor((offset + index) / 7),
    column: (offset + index) % 7,
    isLastRow: Math.floor((offset + index) / 7) === lastRow
  }))
}

export function buildYearMonths(timestamp: number) {
  const year = new Date(timestamp).getFullYear()
  return Array.from({ length: 12 }, (_, month) => ({ date: new Date(year, month, 1).getTime(), month }))
}
