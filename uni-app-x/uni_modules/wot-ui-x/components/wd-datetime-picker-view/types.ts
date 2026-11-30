import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 旧库 `Numeric`，用于 formatter 的入参。 */
export type DatetimeNumeric = string | number

/** 日期选择类型，与旧库一致。 */
export type DateTimeType = 'date' | 'year-month' | 'time' | 'datetime' | 'year'

/** 列类型；formatter/filter 按列类型区分文案与数据。 */
export type DatetimePickerViewColumnType = 'year' | 'month' | 'date' | 'hour' | 'minute' | 'second'

/**
 * 列选项：`label` 用于展示，`value` 用于回写选中值，`disabled` 由 columnFormatter 生成。
 * 传入自定义 `valueKey`/`labelKey` 时，选项会额外带一份同值自定义键。
 */
export type DatetimePickerViewOption = {
  /** 选项值。 */
  value: number
  /** 选项显示文本。 */
  label: string
  /** 是否禁用；仅 Picker 的区间联动会写入。 */
  disabled?: boolean
}

/** 一列原始数据：只含数字值，尚未经过 formatter。 */
export type DatetimePickerViewColumn = {
  /** 列类型。 */
  type: DatetimePickerViewColumnType
  /** 该列的候选值。 */
  values: number[]
}

/** filter 入参/返回值，与旧库同名同形。 */
export type DatetimePickerViewFilter = (options: DatetimePickerViewColumn) => number[]

/** formatter 入参：列类型与已补零的两位文本。 */
export type DatetimePickerViewFormatter = (type: DatetimePickerViewColumnType, value: DatetimeNumeric) => string

/** 列格式化函数：拿到已生成的二维选项后整体改写。 */
export type DatetimePickerViewColumnFormatter = (columns: DatetimePickerViewOption[][]) => DatetimePickerViewOption[][]

/** change 事件载荷；`columns` 为未格式化、未禁用的原始列数据。 */
export interface DatetimePickerViewChangePayload {
  /** 回写后的内部值：日期类型为时间戳，time 类型为 `HH:mm` / `HH:mm:ss`。 */
  value: string | number
  /** 触发时的原始列数据。 */
  columns: DatetimePickerViewColumn[]
}

/** 组件暴露方法。 */
export type DatetimePickerViewExpose = {
  /** 读取底层 PickerView 的选中项；未就绪时为 undefined。 */
  getSelectedOptions: () => Record<string, any> | Record<string, any>[] | undefined
  /** 按当前 props 修正入参。 */
  correctValue: (value: string | number) => string | number
  /** 按当前内部值生成原始列数据。 */
  getOriginColumns: () => DatetimePickerViewColumn[]
}

export const datetimePickerViewProps = {
  ...baseProps,
  /**
   * 选中项；time 类型为字符串，其余类型为时间戳。
   * 必填
   */
  modelValue: { type: [String, Number] as PropType<string | number>, required: true as const },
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
   * 选项对象中 value 对应的 key。
   * 默认值: 'value'
   */
  valueKey: { type: String, default: 'value' },
  /**
   * 选项对象中展示文本对应的 key。
   * 默认值: 'label'
   */
  labelKey: { type: String, default: 'label' },
  /**
   * 选择器类型。
   * 可选值: 'date' / 'year-month' / 'time' / 'datetime' / 'year'
   * 默认值: 'datetime'
   */
  type: { type: String as PropType<DateTimeType>, default: 'datetime' },
  /**
   * 自定义过滤选项的函数，返回该列的候选值。
   */
  filter: Function as PropType<DatetimePickerViewFilter>,
  /**
   * 自定义选项文案的格式化函数。
   */
  formatter: Function as PropType<DatetimePickerViewFormatter>,
  /**
   * 自定义列格式化函数，可整体替换二维选项。
   */
  columnFormatter: Function as PropType<DatetimePickerViewColumnFormatter>,
  /**
   * 最小日期。
   * 默认值: 十年前的 1 月 1 日
   */
  minDate: { type: Number, default: new Date(new Date().getFullYear() - 10, 0, 1).getTime() },
  /**
   * 最大日期。
   * 默认值: 十年后的 12 月 31 日
   */
  maxDate: { type: Number, default: new Date(new Date().getFullYear() + 10, 11, 31).getTime() },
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
   * 手指松开时立即触发 change；uni-app x 官方 picker-view 表未列出该属性，
   * 这里保留声明并原样透传，实际生效情况需分端核验。
   * 默认值: false
   */
  immediateChange: { type: Boolean, default: false },
  /**
   * 可选区间下边界，与 minDate 取交集。
   */
  boundaryMinDate: Number,
  /**
   * 可选区间上边界，与 maxDate 取交集。
   */
  boundaryMaxDate: Number
}

export type DatetimePickerViewProps = ExtractPropTypes<typeof datetimePickerViewProps>

export type DatetimePickerViewInstance = ComponentPublicInstance<DatetimePickerViewProps, DatetimePickerViewExpose>
