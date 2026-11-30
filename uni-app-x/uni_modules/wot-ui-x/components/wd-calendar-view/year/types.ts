import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import type { CalendarDayItem, CalendarFormatter, CalendarFormatValue, CalendarType } from '../types'

/** 年面板单元；在日期单元基础上复用 `text` 展示月份。 */
export type YearMonthView = CalendarDayItem & {
  /** 渲染用类名。 */
  classes: string
  /** 范围起点右侧的连续背景。 */
  showStartHalf: boolean
  /** 范围终点左侧的连续背景。 */
  showEndHalf: boolean
  /** 单元格布局样式。 */
  cellStyle: string
  /** 月份内容容器样式。 */
  containerStyle: string
  /** 月份数字样式。 */
  textStyle: string
  /** 顶部辅助信息容器样式（绝对定位）。 */
  topStyle: string
  /** 底部辅助信息容器样式（绝对定位）。 */
  bottomStyle: string
  /** 顶部/底部辅助信息文字样式。 */
  infoTextStyle: string
}

export const yearProps = {
  /**
   * 日期类型。
   */
  type: { type: String as PropType<CalendarType>, required: true as const },
  /**
   * 当前年份首日时间戳。
   */
  date: { type: Number, required: true as const },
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
   * 默认时间二维数组 `[[时, 分, 秒], [时, 分, 秒]]`。
   */
  defaultTime: { type: Array as PropType<number[][]> },
  /**
   * 是否展示年份标题。
   */
  showTitle: { type: Boolean, default: true }
}

export type YearProps = ExtractPropTypes<typeof yearProps>

export type YearInstance = ComponentPublicInstance<YearProps>
