import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import type { CalendarDayItem, CalendarFormatter, CalendarType, CalendarFormatValue } from '../types'

/** 月份面板单元；`formatter` 在 `CalendarDayItem` 基础上追加的展示字段。 */
export interface MonthDayView extends CalendarDayItem {
  /** 渲染用类名，保持旧 `is-*` 语义。 */
  classes: string
  /** 范围起点右侧的连续背景。 */
  showStartHalf: boolean
  /** 范围终点左侧的连续背景。 */
  showEndHalf: boolean
  /** 单元格布局样式。 */
  cellStyle: string
  /** 单元格内容容器样式（背景、圆角、层级）。 */
  containerStyle: string
  /** 日期数字样式；App 上每个 text 必须显式颜色与字号。 */
  textStyle: string
  /** 顶部辅助信息容器样式（绝对定位）。 */
  topStyle: string
  /** 底部辅助信息容器样式（绝对定位）。 */
  bottomStyle: string
  /** 顶部/底部辅助信息文字样式。 */
  infoTextStyle: string
}

export const monthProps = {
  /**
   * 日期类型。
   */
  type: { type: String as PropType<CalendarType>, required: true as const },
  /**
   * 当前月份首日时间戳。
   */
  date: { type: Number, required: true as const },
  /**
   * 选中值，为 13 位时间戳或时间戳数组。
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
   * 周起始天。
   */
  firstDayOfWeek: { type: Number, required: true as const },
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
   * 默认时间二维数组 `[[时, 分, 秒], [时, 分, 秒]]`。
   */
  defaultTime: { type: Array as PropType<number[][]> },
  /**
   * 是否展示月份标题。
   */
  showTitle: { type: Boolean, default: true }
}

export type MonthProps = ExtractPropTypes<typeof monthProps>

/** change 事件载荷；`type` 仅时间范围重新编辑开始/结束时出现。 */
export interface MonthChangePayload {
  value: CalendarFormatValue
  type?: 'start' | 'end'
}

export type MonthInstance = ComponentPublicInstance<MonthProps>
