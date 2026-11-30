import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { DatetimePickerViewFilter, DatetimePickerViewFormatter } from '../wd-datetime-picker-view/types'

const now = new Date()
const defaultMinDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()).getTime()
const defaultMaxDate = new Date(now.getFullYear(), now.getMonth() + 6, now.getDate(), 23, 59, 59).getTime()

/** 日历类型，九种，与旧库一致。 */
export type CalendarType = 'date' | 'dates' | 'datetime' | 'week' | 'month' | 'daterange' | 'datetimerange' | 'weekrange' | 'monthrange'

/** 面板切换模式。 */
export type CalendarSwitchMode = 'none' | 'month' | 'year-month'

/** 选中值形态：单值、区间（允许未选满）或空。 */
export type CalendarFormatValue = number | (number | null)[] | null

/** 日期单元状态。 */
export type CalendarDayType = '' | 'start' | 'middle' | 'end' | 'selected' | 'same' | 'current' | 'multiple-middle' | 'multiple-selected'

/** 单个日期/月份单元；`formatter` 拿到并返回这个结构。 */
export type CalendarDayItem = {
  /** 日期时间戳 */
  date: number
  /** 日期显示文本 */
  text?: number | string
  /** 顶部信息 */
  topInfo?: string
  /** 底部信息 */
  bottomInfo?: string
  /** 日期类型 */
  type?: CalendarDayType
  /** 是否禁用 */
  disabled?: boolean
  /** 是否是这行的最后一个日期 */
  isLastRow?: boolean
  /** 自定义类名 */
  customClass?: string
}

/** 日期格式化函数。 */
export type CalendarFormatter = (day: CalendarDayItem) => CalendarDayItem

/** 时间过滤函数，复用 DatetimePickerView 的公开类型。 */
export type CalendarTimeFilter = DatetimePickerViewFilter

/** 时间格式化函数，复用 DatetimePickerView 的公开类型。 */
export type CalendarTimeFormatter = DatetimePickerViewFormatter

export const calendarViewProps = {
  ...baseProps,
  /**
   * 选中值，为 13 位时间戳或时间戳数组；`null` 表示未选择，`0` 仍是合法时间戳。
   * 必填
   */
  modelValue: { type: [Number, Array, null] as PropType<CalendarFormatValue>, required: true as const },
  /**
   * 日期类型。
   * 可选值: 'date' | 'dates' | 'datetime' | 'week' | 'month' | 'daterange' | 'datetimerange' | 'weekrange' | 'monthrange'
   * 默认值: 'date'
   */
  type: { type: String as PropType<CalendarType>, default: 'date' },
  /**
   * 最小日期，为 13 位时间戳。
   * 默认值: 当前日期 - 6 个月
   */
  minDate: { type: Number, default: defaultMinDate },
  /**
   * 最大日期，为 13 位时间戳。
   * 默认值: 当前日期 + 6 个月
   */
  maxDate: { type: Number, default: defaultMaxDate },
  /**
   * 周起始天，0 表示周日。
   * 默认值: 0
   */
  firstDayOfWeek: { type: Number, default: 0 },
  /**
   * 日期格式化函数。
   */
  formatter: Function as PropType<CalendarFormatter>,
  /**
   * 范围选择的最大天数/周数/月数。
   */
  maxRange: Number,
  /**
   * 超出最大范围时的提示文案。
   */
  rangePrompt: String,
  /**
   * 范围类型是否允许选择同一天/同一周/同一月。
   * 默认值: false
   */
  allowSameDay: { type: Boolean, default: false },
  /**
   * 是否展示面板标题，自动计算当前滚动的月份/年份。
   * 默认值: true
   */
  showPanelTitle: { type: Boolean, default: true },
  /**
   * 选中日期所使用的当日内具体时刻，`HH:mm:ss` 或 `[开始, 结束]`。
   * 默认值: '00:00:00'
   */
  defaultTime: { type: [String, Array] as PropType<string | string[]>, default: '00:00:00' },
  /**
   * 可滚动面板的高度。
   * 默认值: 316
   */
  panelHeight: { type: Number, default: 316 },
  /**
   * 时间选项过滤函数，仅 datetime / datetimerange 生效。
   */
  timeFilter: Function as PropType<CalendarTimeFilter>,
  /**
   * 时间选项高度。
   * 默认值: 44
   */
  timeItemHeight: { type: Number, default: 44 },
  /**
   * 时间可见选项数量。
   * 默认值: 3
   */
  timeVisibleItemCount: { type: Number, default: 3 },
  /**
   * 是否不展示秒，仅 datetime / datetimerange 生效。
   * 默认值: false
   */
  hideSecond: { type: Boolean, default: false },
  /**
   * 手指松开时立即触发时间选择 change；底层 picker-view 是否支持需分端核验。
   * 默认值: false
   */
  immediateChange: { type: Boolean, default: false },
  /**
   * 切换模式：none 平铺 / month 按月切换 / year-month 按年与月切换。
   * 默认值: 'none'
   */
  switchMode: { type: String as PropType<CalendarSwitchMode>, default: 'none' }
}

export type CalendarViewProps = ExtractPropTypes<typeof calendarViewProps>

/** 组件暴露方法。 */
export type CalendarViewExpose = {
  /** 使当前日期或选中日期滚动到可视区域。 */
  scrollIntoView: () => void
}

export type CalendarViewInstance = ComponentPublicInstance<CalendarViewProps, CalendarViewExpose>
