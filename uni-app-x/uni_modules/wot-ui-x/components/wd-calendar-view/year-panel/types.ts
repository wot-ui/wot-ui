import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import type { CalendarFormatter, CalendarFormatValue, CalendarSwitchMode, CalendarType } from '../types'

/** 年份信息：首日时间戳与滚动高度。 */
export interface YearInfo {
  /** 日期时间戳 */
  date: number
  /** 高度 */
  height: number
}

export const yearPanelProps = {
  /**
   * 日期类型。
   */
  type: { type: String as PropType<CalendarType>, required: true as const },
  /**
   * 选中值。
   */
  value: { type: [Number, Array, null] as PropType<CalendarFormatValue>, required: true as const },
  /**
   * 最小日期。
   */
  minDate: { type: Number, required: true as const },
  /**
   * 最大日期。
   */
  maxDate: { type: Number, required: true as const },
  /**
   * 日期格式化函数。
   */
  formatter: Function as PropType<CalendarFormatter>,
  /**
   * 范围选择最大月数。
   */
  maxRange: Number,
  /**
   * 超限提示文案。
   */
  rangePrompt: String,
  /**
   * 范围类型是否允许同一月。
   */
  allowSameDay: { type: Boolean, default: false },
  /**
   * 是否展示面板标题。
   */
  showPanelTitle: { type: Boolean, default: true },
  /**
   * 默认时间二维数组。
   */
  defaultTime: { type: Array as PropType<number[][]> },
  /**
   * 可滚动面板的高度。
   */
  panelHeight: { type: Number, required: true as const },
  /**
   * 切换模式。
   */
  switchMode: { type: String as PropType<CalendarSwitchMode>, default: 'none' }
}

export type YearPanelProps = ExtractPropTypes<typeof yearPanelProps>

export type YearPanelExpose = {
  /** 使当前日期或选中日期滚动到可视区域。 */
  scrollIntoView: () => void
}

export type YearPanelInstance = ComponentPublicInstance<YearPanelProps, YearPanelExpose>
