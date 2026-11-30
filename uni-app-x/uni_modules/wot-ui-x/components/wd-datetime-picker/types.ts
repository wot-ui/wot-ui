import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { DateTimeType, DatetimePickerViewColumn, DatetimePickerViewFilter, DatetimePickerViewFormatter } from '../wd-datetime-picker-view/types'

/** 单值或区间：区间固定 `[开始, 结束]` 两项。 */
export type DatetimePickerValue = string | number | Array<string | number>

/** 确定前校验：单值收到标量，区间收到 `[开始, 结束]`。 */
export type DatetimePickerBeforeConfirm = (value: DatetimePickerValue) => boolean | Promise<boolean>

/** 区间标签格式化：收到 `{ label, value }` 选中项数组。 */
export type DatetimePickerDisplayFormatTabLabel = (items: Record<string, any>[]) => string

/** change / confirm 事件载荷。 */
export interface DatetimePickerValuePayload {
  /** 提交或变更的值。 */
  value: DatetimePickerValue
}

/** view 层 change 载荷，保留旧字段形态。 */
export interface DatetimePickerViewChangeEvent {
  /** 修正后的内部值。 */
  value: string | number
  /** 触发时的原始列数据。 */
  columns: DatetimePickerViewColumn[]
}

/** 组件暴露方法。 */
export type DatetimePickerExpose = {
  /** 打开弹窗。 */
  open: () => void
  /** 关闭弹窗；等同点击取消。 */
  close: () => void
}

/** 组件事件；用类型别名而不是 interface，才能满足 defineEmits 的 Record 约束。 */
export type DatetimePickerEmits = {
  change: [payload: DatetimePickerValuePayload]
  open: []
  toggle: [value: string | number]
  cancel: []
  confirm: [payload: DatetimePickerValuePayload]
  'update:modelValue': [value: DatetimePickerValue]
  'update:visible': [value: boolean]
}

export const datetimePickerProps = {
  ...baseProps,
  /**
   * 选项高度。
   * 默认值: 44
   */
  itemHeight: { type: Number, default: 44 },
  /**
   * 可见选项数量。
   * 默认值: 6
   */
  visibleItemCount: { type: Number, default: 6 },
  /**
   * 弹出层标题。
   */
  title: String,
  /**
   * 取消按钮文案；留空使用“取消”。
   */
  cancelButtonText: String,
  /**
   * 确认按钮文案；留空使用“完成”。
   */
  confirmButtonText: String,
  /**
   * 点击遮罩是否关闭。
   * 默认值: true
   */
  closeOnClickModal: { type: Boolean, default: true },
  /**
   * 底部安全区内边距；x Popup 没有该能力，由本组件补齐。
   * 默认值: true
   */
  safeAreaInsetBottom: { type: Boolean, default: true },
  /**
   * 选项值对应的键名。
   * 默认值: 'value'
   */
  valueKey: { type: String, default: 'value' },
  /**
   * 选项文本对应的键名。
   * 默认值: 'label'
   */
  labelKey: { type: String, default: 'label' },
  /**
   * 选中项：time 类型为字符串，区间为数组，其余为时间戳。
   * 必填
   */
  modelValue: { type: [String, Number, Array] as PropType<DatetimePickerValue>, required: true as const },
  /**
   * 选择器类型。
   * 可选值: 'date' / 'year-month' / 'time' / 'datetime' / 'year'
   * 默认值: 'datetime'
   */
  type: { type: String as PropType<DateTimeType>, default: 'datetime' },
  /**
   * 最小日期。
   * 默认值: 十年前的 1 月 1 日
   */
  minDate: { type: Number, default: new Date(new Date().getFullYear() - 10, 0, 1).getTime() },
  /**
   * 最大日期。
   * 默认值: 十年后的 12 月 31 日 23:59:59
   */
  maxDate: { type: Number, default: new Date(new Date().getFullYear() + 10, 11, 31, 23, 59, 59).getTime() },
  /**
   * 最小小时，time 类型生效。
   * 默认值: 0
   */
  minHour: { type: Number, default: 0 },
  /**
   * 最大小时，time 类型生效。
   * 默认值: 23
   */
  maxHour: { type: Number, default: 23 },
  /**
   * 最小分钟，time 类型生效。
   * 默认值: 0
   */
  minMinute: { type: Number, default: 0 },
  /**
   * 最大分钟，time 类型生效。
   * 默认值: 59
   */
  maxMinute: { type: Number, default: 59 },
  /**
   * 是否启用秒选择，仅在 time 与 datetime 类型下生效。
   * 默认值: false
   */
  useSecond: { type: Boolean, default: false },
  /**
   * 最小秒数，仅在 time 与 datetime 类型下生效。
   * 默认值: 0
   */
  minSecond: { type: Number, default: 0 },
  /**
   * 最大秒数，仅在 time 与 datetime 类型下生效。
   * 默认值: 59
   */
  maxSecond: { type: Number, default: 59 },
  /**
   * 自定义过滤选项的函数，返回该列的候选值。
   */
  filter: Function as PropType<DatetimePickerViewFilter>,
  /**
   * 自定义选项文案的格式化函数。
   */
  formatter: Function as PropType<DatetimePickerViewFormatter>,
  /**
   * 确定前校验函数，接收值快照，返回 boolean 或 Promise<boolean>。
   */
  beforeConfirm: Function as PropType<DatetimePickerBeforeConfirm>,
  /**
   * 区间模式下自定义标签文案的格式化函数。
   */
  displayFormatTabLabel: Function as PropType<DatetimePickerDisplayFormatTabLabel>,
  /**
   * 弹窗层级。
   * 默认值: 15
   */
  zIndex: { type: Number, default: 15 },
  /**
   * 传给 DatetimePickerView 的外部样式类。
   * 默认值: ''
   */
  customViewClass: { type: String, default: '' },
  /**
   * 手指松开时立即触发 change；uni-app x 官方 picker-view 表未列出该属性，
   * 这里保留声明并原样透传，实际生效情况需分端核验。
   * 默认值: false
   */
  immediateChange: { type: Boolean, default: false },
  /**
   * 是否外移到页面宿主。
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false },
  /**
   * 控制弹窗显示。
   * 默认值: false
   */
  visible: { type: Boolean, default: false }
}

export type DatetimePickerProps = ExtractPropTypes<typeof datetimePickerProps>

export type DatetimePickerInstance = ComponentPublicInstance<DatetimePickerProps, DatetimePickerExpose>
