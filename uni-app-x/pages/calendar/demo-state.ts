import { ref } from 'vue'
import type { CalendarDayItem, CalendarFormatter, CalendarFormatValue } from '../../uni_modules/wot-ui-x/components/wd-calendar-view/types'
import { formatDate, getWeekNumber, padZero } from '../../uni_modules/wot-ui-x/components/wd-calendar-view/utils'
import type { CalendarBeforeConfirm } from '../../uni_modules/wot-ui-x/components/wd-calendar/types'

/** 旧 Demo 的日期偏移均以 24 小时为一天；演示数据仅用于展示，不参与范围计算。 */
export const CALENDAR_DEMO_DAY = 24 * 60 * 60 * 1000

/** 旧 Demo 的“今天/618/双11”文案，取自 zh-CN 语言包。 */
export const calendarDemoText = {
  today: '今天',
  promotion618: '618大促',
  promotionDouble11: '京东双11',
  start: '开始',
  end: '结束',
  startEnd: '开始/结束',
  shortcut7: '近7天',
  shortcut15: '近15天',
  shortcut30: '近30天',
  beginTime: '活动开始时间',
  endTime: '活动结束时间'
}

/**
 * 旧 Calendar Demo 的完整状态。
 *
 * 默认值与原页一致：单个日期取当前时间，范围取“前 N 天 ~ 现在”，空数组保留空选择。
 */
export function createCalendarDemo(now = Date.now()) {
  const minDate = ref(new Date(new Date(now).getFullYear() - 20, new Date(now).getMonth() - 6, new Date(now).getDate()).getTime())
  const switchMode = ref<'none' | 'month' | 'year-month'>('none')

  const value1 = ref<CalendarFormatValue>(now)
  const value2 = ref<CalendarFormatValue>([now - CALENDAR_DEMO_DAY * 3, now])
  const value3 = ref<CalendarFormatValue>([])
  const value4 = ref<CalendarFormatValue>(now)
  const value5 = ref<CalendarFormatValue>([now - CALENDAR_DEMO_DAY * 3, now - CALENDAR_DEMO_DAY])
  const value6 = ref<CalendarFormatValue>(now)
  const value7 = ref<CalendarFormatValue>(now)
  const value8 = ref<CalendarFormatValue>([now - CALENDAR_DEMO_DAY * 14, now])
  const value9 = ref<CalendarFormatValue>([now - CALENDAR_DEMO_DAY * 33, now])
  const value10 = ref<CalendarFormatValue>(now)
  const value11 = ref<CalendarFormatValue>([now - CALENDAR_DEMO_DAY * 3, now])
  const value12 = ref<CalendarFormatValue>([])
  const value13 = ref<CalendarFormatValue>([now - CALENDAR_DEMO_DAY * 3, now])
  const value14 = ref<CalendarFormatValue>(null)
  const value16 = ref<CalendarFormatValue>(now)
  const value19 = ref<CalendarFormatValue>(now)

  const show1 = ref(false)
  const show2 = ref(false)
  const show3 = ref(false)
  const show4 = ref(false)
  const show5 = ref(false)
  const show6 = ref(false)
  const show7 = ref(false)
  const show8 = ref(false)
  const show9 = ref(false)
  const show10 = ref(false)
  const show11 = ref(false)
  const show12 = ref(false)
  const show13 = ref(false)
  const show14 = ref(false)
  const show16 = ref(false)
  const show19 = ref(false)

  return {
    minDate,
    switchMode,
    value1,
    value2,
    value3,
    value4,
    value5,
    value6,
    value7,
    value8,
    value9,
    value10,
    value11,
    value12,
    value13,
    value14,
    value16,
    value19,
    show1,
    show2,
    show3,
    show4,
    show5,
    show6,
    show7,
    show8,
    show9,
    show10,
    show11,
    show12,
    show13,
    show14,
    show16,
    show19
  }
}

/** 旧 Demo 的日期格式化：今天置顶，618/双11 标记活动，起止状态补底部说明。 */
export function createCalendarFormatter(now = Date.now()): CalendarFormatter {
  const today = new Date(now)
  return (day: CalendarDayItem) => {
    const date = new Date(day.date)
    const year = date.getFullYear()
    const month = date.getMonth()
    const dateOfMonth = date.getDate()

    if (year === today.getFullYear() && month === today.getMonth() && dateOfMonth === today.getDate()) {
      day.topInfo = calendarDemoText.today
    }
    if (month === 5 && dateOfMonth === 18) day.topInfo = calendarDemoText.promotion618
    if (month === 10 && dateOfMonth === 11) day.topInfo = calendarDemoText.promotionDouble11
    if (day.type === 'start') day.bottomInfo = calendarDemoText.start
    if (day.type === 'end') day.bottomInfo = calendarDemoText.end
    if (day.type === 'same') day.bottomInfo = calendarDemoText.startEnd
    return day
  }
}

/** 旧 Demo 的快捷选项，`id` 表示天数。 */
export function createCalendarShortcuts() {
  return [
    { text: calendarDemoText.shortcut7, id: 7 },
    { text: calendarDemoText.shortcut15, id: 15 },
    { text: calendarDemoText.shortcut30, id: 30 }
  ]
}

/** 快捷项回调：以“昨天”为结束，向前推 `id` 天。 */
export function calendarShortcutRange(item: Record<string, any>, now = Date.now()): number[] {
  const dayDiff = Number(item.id)
  const endDate = now - CALENDAR_DEMO_DAY
  const startDate = endDate - dayDiff * CALENDAR_DEMO_DAY
  return [startDate, endDate]
}

/** 旧 Demo 单元格的展示值。 */
export function formatCalendarValue(value: CalendarFormatValue, type: string): string {
  if (value === null || value === undefined) return ''
  switch (type) {
    case 'date':
      return formatDate(value as number, 'YYYY-MM-DD')
    case 'dates':
      return (value as number[]).map((item) => formatDate(item, 'YYYY-MM-DD')).join(', ')
    case 'daterange': {
      if (!Array.isArray(value)) return ''
      return `${value[0] !== null && value[0] !== undefined ? formatDate(value[0], 'YYYY-MM-DD') : ''} - ${
        value[1] !== null && value[1] !== undefined ? formatDate(value[1], 'YYYY-MM-DD') : ''
      }`
    }
    case 'datetime':
      return formatDate(value as number, 'YYYY-MM-DD HH:mm:ss')
    case 'datetimerange': {
      if (!Array.isArray(value)) return ''
      return `${value[0] !== null && value[0] !== undefined ? formatDate(value[0], 'YYYY-MM-DD HH:mm:ss') : ''} - ${
        value[1] !== null && value[1] !== undefined ? formatDate(value[1], 'YYYY-MM-DD HH:mm:ss') : ''
      }`
    }
    case 'week': {
      const year = new Date(value as number).getFullYear()
      return `${year} 第${padZero(getWeekNumber(value as number))}周`
    }
    case 'month':
      return formatDate(value as number, 'YYYY-MM')
    case 'weekrange': {
      if (!Array.isArray(value)) return ''
      const start = value[0]
      const end = value[1]
      if (!start || !end) return ''
      return `${new Date(start).getFullYear()} 第${padZero(getWeekNumber(start))}周 - ${new Date(end).getFullYear()} 第${padZero(
        getWeekNumber(end)
      )}周`
    }
    case 'monthrange': {
      if (!Array.isArray(value)) return ''
      return `${value[0] !== null && value[0] !== undefined ? formatDate(value[0], 'YYYY-MM') : ''} - ${
        value[1] !== null && value[1] !== undefined ? formatDate(value[1], 'YYYY-MM') : ''
      }`
    }
    default:
      return ''
  }
}

/** 旧 Demo 的“自定义展示”单元格文案，固定 `YY年MM月DD日`。 */
export function formatCalendarDisplayRange(value: CalendarFormatValue): string {
  if (!Array.isArray(value)) return ''
  const start = value[0] !== null && value[0] !== undefined ? formatDate(value[0], 'YY年MM月DD日') : ''
  const end = value[1] !== null && value[1] !== undefined ? formatDate(value[1], 'YY年MM月DD日') : ''
  return `${start} - ${end}`
}

/** 旧 Demo 的 `inner-display-format`。 */
export function calendarInnerDisplayFormat(value: number | null | undefined, rangeType: 'start' | 'end'): string {
  if (value === null || value === undefined) return rangeType === 'start' ? calendarDemoText.beginTime : calendarDemoText.endTime
  return formatDate(value, 'YY年MM月DD日')
}

/** 旧 Demo 的 `before-confirm`：晚于今天时提示无数据并阻止确认。 */
export function isCalendarFutureDate(value: CalendarFormatValue, now = Date.now()): boolean {
  return typeof value === 'number' && value > now
}

/** 构造旧 Demo 的 beforeConfirm；toast 由页面注入，便于固定时间测试。 */
export function createCalendarBeforeConfirm(showError: (message: string) => void, now = () => Date.now()): CalendarBeforeConfirm {
  return (value) => {
    if (isCalendarFutureDate(value, now())) {
      showError('该日期暂无数据')
      return false
    }
    return true
  }
}

/** 旧 Demo 的“选择今天”：先写当前时间，再在下一 tick 写今天 00:00:00。 */
export function getCalendarToday(now = Date.now()): number {
  const value = new Date(now)
  value.setHours(0, 0, 0, 0)
  return value.getTime()
}
