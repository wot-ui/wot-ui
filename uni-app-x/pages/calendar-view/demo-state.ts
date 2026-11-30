import { ref } from 'vue'
import type {
  CalendarDayItem,
  CalendarFormatter,
  CalendarFormatValue,
  CalendarSwitchMode,
  CalendarType
} from '../../uni_modules/wot-ui-x/components/wd-calendar-view/types'

/** 旧 Demo 的日期偏移均以 24 小时为一天；演示数据仅用于展示。 */
export const CALENDAR_VIEW_DEMO_DAY = 24 * 60 * 60 * 1000

/** 旧 Demo 的 formatter 文案，取自 zh-CN 语言包。 */
export const calendarViewDemoText = {
  today: '今天',
  promotion618: '618大促',
  promotionDouble11: '京东双11',
  start: '开始',
  end: '结束',
  startEnd: '开始/结束'
}

/**
 * 旧 CalendarView Demo 的完整状态。
 *
 * `value2` 保持 null（多选未选），`value3` 的 33 天区间同时用于“日期范围选择”和
 * “允许同一日期”两个示例，与旧页面共用同一份数据。
 */
export function createCalendarViewDemo(now = Date.now()) {
  const type1 = ref<CalendarType>('date')
  const type2 = ref<CalendarType>('daterange')
  const switchMode = ref<CalendarSwitchMode>('none')

  const value1 = ref<CalendarFormatValue>(now)
  const value2 = ref<CalendarFormatValue>(null)
  const value3 = ref<CalendarFormatValue>([now - CALENDAR_VIEW_DEMO_DAY * 33, now])
  const value4 = ref<CalendarFormatValue>(now)
  const value5 = ref<CalendarFormatValue>([now - CALENDAR_VIEW_DEMO_DAY * 3, now - CALENDAR_VIEW_DEMO_DAY])
  const value6 = ref<CalendarFormatValue>([now - CALENDAR_VIEW_DEMO_DAY * 3, now - CALENDAR_VIEW_DEMO_DAY])
  const value7 = ref<CalendarFormatValue>([now - CALENDAR_VIEW_DEMO_DAY * 3, now - CALENDAR_VIEW_DEMO_DAY])
  const value8 = ref<CalendarFormatValue>([now - CALENDAR_VIEW_DEMO_DAY * 3, now - CALENDAR_VIEW_DEMO_DAY])

  return { type1, type2, switchMode, value1, value2, value3, value4, value5, value6, value7, value8 }
}

/** 旧 Demo 的日期格式化：今天置顶，618/双11 标记活动，起止状态补底部说明。 */
export function createCalendarViewFormatter(now = Date.now()): CalendarFormatter {
  const today = new Date(now)
  return (day: CalendarDayItem) => {
    const date = new Date(day.date)
    if (date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate()) {
      day.topInfo = calendarViewDemoText.today
    }
    if (date.getMonth() === 5 && date.getDate() === 18) day.topInfo = calendarViewDemoText.promotion618
    if (date.getMonth() === 10 && date.getDate() === 11) day.topInfo = calendarViewDemoText.promotionDouble11
    if (day.type === 'start') day.bottomInfo = calendarViewDemoText.start
    if (day.type === 'end') day.bottomInfo = calendarViewDemoText.end
    if (day.type === 'same') day.bottomInfo = calendarViewDemoText.startEnd
    return day
  }
}
