import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { CalendarFormatValue, CalendarFormatter, CalendarSwitchMode, CalendarTimeFilter, CalendarType } from '../wd-calendar-view/types'

const now = new Date()
const defaultMinDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()).getTime()
const defaultMaxDate = new Date(now.getFullYear(), now.getMonth() + 6, now.getDate(), 23, 59, 59).getTime()

export const calendarProps = {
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
   * 选中日期所使用的当日内具体时刻，`HH:mm:ss` 或 `[开始, 结束]`。
   */
  defaultTime: { type: [String, Array] as PropType<string | string[]> },
  /**
   * 时间选项过滤函数，仅 datetime / datetimerange 生效。
   */
  timeFilter: Function as PropType<CalendarTimeFilter>,
  /**
   * 是否不展示秒，仅 datetime / datetimerange 生效。
   * 默认值: false
   */
  hideSecond: { type: Boolean, default: false },
  /**
   * 弹层标题。
   */
  title: String,
  /**
   * 点击遮罩是否关闭。
   * 默认值: true
   */
  closeOnClickModal: { type: Boolean, default: true },
  /**
   * 弹层层级。
   * 默认值: 15
   */
  zIndex: { type: Number, default: 15 },
  /**
   * 是否显示确定按钮；关闭后在选中值有效时自动确认。
   * 默认值: true
   */
  showConfirm: { type: Boolean, default: true },
  /**
   * 确定按钮文字。
   */
  confirmText: String,
  /**
   * 自定义范围选择类型的面板内部回显。
   */
  innerDisplayFormat: Function as PropType<CalendarInnerDisplayFormat>,
  /**
   * 范围文案是否省略显示。
   * 默认值: false
   */
  ellipsis: { type: Boolean, default: false },
  /**
   * 是否显示类型切换功能。
   * 默认值: false
   */
  showTypeSwitch: { type: Boolean, default: false },
  /**
   * 快捷选项，为对象数组，其中对象的 text 必传。
   * 默认值: []
   */
  shortcuts: { type: Array as PropType<Record<string, any>[]>, default: () => [] },
  /**
   * 快捷操作点击回调；可同步返回，也可返回 Promise。
   */
  onShortcutsClick: Function as PropType<CalendarOnShortcutsClick>,
  /**
   * 弹出面板是否设置底部安全距离。
   * 默认值: true
   */
  safeAreaInsetBottom: { type: Boolean, default: true },
  /**
   * 确定前校验函数，接收目标 value；返回 false、抛错或 reject 都会阻止确认。
   */
  beforeConfirm: Function as PropType<CalendarBeforeConfirm>,
  /**
   * 自定义面板内部视图类名。
   * 默认值: ''
   */
  customViewClass: { type: String, default: '' },
  /**
   * 手指松开时立即触发时间选择 change。
   * 默认值: false
   */
  immediateChange: { type: Boolean, default: false },
  /**
   * 是否从页面中脱离出来。
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false },
  /**
   * 控制弹窗显示。
   * 默认值: false
   */
  visible: { type: Boolean, default: false },
  /**
   * 可滚动面板的高度。
   * 默认值: 316
   */
  panelHeight: { type: Number, default: 316 },
  /**
   * 是否展示面板标题。
   * 默认值: true
   */
  showPanelTitle: { type: Boolean, default: true },
  /**
   * 切换模式。
   * 默认值: 'none'
   */
  switchMode: { type: String as PropType<CalendarSwitchMode>, default: 'none' },
  /**
   * 弹层动画持续时间，单位 ms。
   * 默认值: 200
   */
  duration: { type: Number, default: 200 }
}

export type CalendarInnerDisplayFormat = (value: number | null | undefined, rangeType: 'start' | 'end', type: CalendarType) => string

export type CalendarBeforeConfirm = (value: CalendarFormatValue) => boolean | Promise<boolean>

export type CalendarOnShortcutsClickOption = {
  item: Record<string, any>
  index: number
}

/**
 * 快捷项返回值：合法选中值；异步返回时在解析后写入草稿。
 *
 * 旧类型只声明同步返回值，这里放宽为 Promise 以覆盖真实实现可异步取数的场景。
 */
export type CalendarOnShortcutsClick = (option: CalendarOnShortcutsClickOption) => CalendarFormatValue | Promise<CalendarFormatValue>

export type CalendarExpose = {
  /** 关闭日历弹层。 */
  close: () => void
  /** 打开日历弹层。 */
  open: () => void
}

export type CalendarProps = ExtractPropTypes<typeof calendarProps>

export type CalendarInstance = ComponentPublicInstance<CalendarProps, CalendarExpose>
