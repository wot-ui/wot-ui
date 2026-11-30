import type { CalendarType } from '../wd-calendar-view/types'
import { formatDate, getWeekNumber, padZero } from '../wd-calendar-view/utils'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('calendar')

/**
 * 范围类型的内部回显文案，纯函数便于固定日期测试。
 *
 * 旧实现放在组件内的 `formatRange`：按类型取日期/时间/周/月格式，未选值时按起止侧返回占位文案。
 */
export function formatRangeValue(value: number | null | undefined, rangeType: 'start' | 'end', type: CalendarType): string {
  const hasValue = typeof value === 'number' && !Number.isNaN(value)
  switch (type) {
    case 'daterange':
      if (!hasValue) return rangeType === 'end' ? translate('endTime') : translate('startTime')
      return formatDate(value as number, translate('dateFormat'))
    case 'datetimerange':
      if (!hasValue) return rangeType === 'end' ? translate('endTime') : translate('startTime')
      return formatDate(value as number, translate('timeFormat'))
    case 'weekrange': {
      if (!hasValue) return rangeType === 'end' ? translate('endWeek') : translate('startWeek')
      const year = new Date(value as number).getFullYear()
      return translate('weekFormat', year, padZero(getWeekNumber(value as number)))
    }
    case 'monthrange':
      if (!hasValue) return rangeType === 'end' ? translate('endMonth') : translate('startMonth')
      return formatDate(value as number, translate('monthFormat'))
    default:
      return ''
  }
}

/** 切换类型时把标签页索引映射成日期类型；旧实现只支持日/周/月三组。 */
export function typeForTabIndex(baseType: CalendarType, index: number): CalendarType {
  const range = baseType.indexOf('range') > -1
  const tabs: CalendarType[] = range ? ['daterange', 'weekrange', 'monthrange'] : ['date', 'week', 'month']
  return tabs[index] || tabs[0]
}

/** 日期类型映射成标签页索引；无法匹配时回退首个标签（旧实现对 datetime/dates 会得到 -1）。 */
export function tabIndexForType(type: CalendarType): number {
  const range = type.indexOf('range') > -1
  const tabs: CalendarType[] = range ? ['daterange', 'weekrange', 'monthrange'] : ['date', 'week', 'month']
  const index = tabs.indexOf(type)
  return index > -1 ? index : 0
}
