import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import type { CalendarFormatValue, CalendarFormatter, CalendarSwitchMode, CalendarTimeFilter, CalendarTimeFormatter, CalendarType } from '../types'

/** 月份信息：首日时间戳与滚动高度。 */
export interface MonthInfo {
  /** 日期时间戳 */
  date: number
  /** 高度 */
  height: number
}

export const monthPanelProps = {
  /**
   * 日期类型。
   */
  type: { type: String as PropType<CalendarType>, default: 'date' },
  /**
   * 选中值，为 13 位时间戳或时间戳数组。
   */
  value: { type: [Number, Array, null] as PropType<CalendarFormatValue>, default: null },
  /**
   * 最小日期。
   */
  minDate: { type: Number, required: true as const },
  /**
   * 最大日期。
   */
  maxDate: { type: Number, required: true as const },
  /**
   * 周起始天。
   */
  firstDayOfWeek: { type: Number, default: 0 },
  /**
   * 日期格式化函数。
   */
  formatter: Function as PropType<CalendarFormatter>,
  /**
   * 范围选择最大天数。
   */
  maxRange: Number,
  /**
   * 超限提示文案。
   */
  rangePrompt: String,
  /**
   * 范围类型是否允许同一天。
   */
  allowSameDay: { type: Boolean, default: false },
  /**
   * 是否展示面板标题。
   */
  showPanelTitle: { type: Boolean, default: false },
  /**
   * 默认时间二维数组 `[[时, 分, 秒], [时, 分, 秒]]`。
   */
  defaultTime: { type: Array as PropType<number[][]> },
  /**
   * 可滚动面板的高度。
   */
  panelHeight: { type: Number, default: 378 },
  /**
   * 时间选项高度。
   */
  itemHeight: { type: Number, default: 44 },
  /**
   * 时间可见选项数量。
   */
  visibleItemCount: { type: Number, default: 6 },
  /**
   * 时间选项过滤函数。
   */
  timeFilter: Function as PropType<CalendarTimeFilter>,
  /**
   * 时间选项格式化函数。
   */
  timeFormatter: Function as PropType<CalendarTimeFormatter>,
  /**
   * 是否不展示秒。
   */
  hideSecond: { type: Boolean, default: false },
  /**
   * 手指松开时立即触发时间选择 change。
   */
  immediateChange: { type: Boolean, default: false },
  /**
   * 切换模式。
   */
  switchMode: { type: String as PropType<CalendarSwitchMode>, default: 'none' }
}

export type MonthPanelProps = ExtractPropTypes<typeof monthPanelProps>

/** 当前编辑的时间侧。 */
export type MonthPanelTimeType = 'start' | 'end' | ''

/** 日期单元 change 载荷。 */
export interface MonthPanelDateChange {
  value: CalendarFormatValue
  type?: MonthPanelTimeType
}

export type MonthPanelExpose = {
  /** 使当前日期或选中日期滚动到可视区域。 */
  scrollIntoView: () => void
}

export type MonthPanelInstance = ComponentPublicInstance<MonthPanelProps, MonthPanelExpose>
