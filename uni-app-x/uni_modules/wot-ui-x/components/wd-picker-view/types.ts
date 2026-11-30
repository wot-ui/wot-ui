import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 选项值类型，与旧库 `Numeric` 一致。 */
export type PickerValue = string | number

/**
 * 选项对象。
 *
 * 旧版允许业务透传额外字段，这里保留索引签名；`value`/`label` 在格式化后会补齐，
 * 但不会回写调用方传入的对象。
 */
export type PickerOption = {
  /** 选项值。 */
  value?: PickerValue
  /** 选项显示文本。 */
  label?: PickerValue
  /** 是否禁用。 */
  disabled?: boolean
  /** 级联子选项。 */
  children?: PickerOption[]
  /** 允许额外的自定义属性。 */
  [key: string]: any
}

/**
 * 旧版 `ColumnItem` 别名，保留导出以兼容既有引用。
 * @deprecated Use PickerOption instead
 */
export type ColumnItem = PickerOption

/** 单个选项或原始值。 */
export type PickerColumnItem = PickerValue | PickerOption

/**
 * 一维列数据：既可以是原始值数组，也可以是选项对象数组（级联时为树根）。
 */
export type PickerColumn = PickerColumnItem[]

/**
 * 列数据：一维单列、二维多列或树级联。
 *
 * 旧版 `columns` 的声明是 `(PickerOption | PickerOption[])[]`，比运行时实际支持的
 * 原始值窄；这里按真实能力放宽到原始值与对象均可。
 */
export type PickerColumns = PickerColumn | PickerColumn[]

/** change 事件载荷；selectedIndexes 是纠偏后的下标快照。 */
export type PickerViewChangePayload = {
  /** 所有列选中值。 */
  selectedValues: PickerValue[]
  /** 所有列选中项（内部补全 value/label 后的副本）。 */
  selectedOptions: PickerOption[]
  /** 所有列选中项的 label 文本。 */
  selectedLabels: string[]
  /** 所有列选中下标。 */
  selectedIndexes: number[]
  /** 首个发生变化列的下标；无变化为 -1。 */
  columnIndex: number
}

/** 组件暴露的 8 个方法。 */
export type PickerViewExpose = {
  /** 获取所有列选中项。 */
  getSelectedOptions: () => PickerOption[]
  /** 获取所有列选中值。 */
  getSelectedValues: () => PickerValue[]
  /** 获取所有列数据（深拷贝）。 */
  getColumnsData: () => PickerOption[][]
  /** 获取指定列数据；越界返回空数组。 */
  getColumnData: (columnIndex: number) => PickerOption[]
  /** 获取指定列选中下标；越界返回 -1。 */
  getColumnIndex: (columnIndex: number) => number
  /** 获取所有列选中项 label。 */
  getSelectedLabels: () => string[]
  /** 获取所有列选中下标。 */
  getSelectedIndex: () => number[]
  /** 重置列数据；保留仍然有效的当前选中，否则回退首个可用项。 */
  resetColumns: (columns: PickerColumns) => void
}

export const pickerViewProps = {
  ...baseProps,
  /**
   * 选项高度，单选行、指示器行高和列内容行高共用同一值。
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
   * 是否手指松开时立即触发 change。uni-app x 官方表未列出该属性，
   * 这里保留声明并原样绑定，实际生效情况需分端核验。
   * 默认值: false
   */
  immediateChange: { type: Boolean, default: false },
  /**
   * 是否开启级联模式。
   * 默认值: false
   */
  cascade: { type: Boolean, default: false },
  /**
   * 选项对象中 children 对应的 key。
   * 默认值: 'children'
   */
  childrenKey: { type: String, default: 'children' },
  /**
   * 选中值；按 toString 与列选项匹配。
   * 默认值: []
   */
  modelValue: { type: Array as PropType<PickerValue[]>, default: () => [] },
  /**
   * 列数据，支持原始值/对象的一维单列、二维多列和树级联。
   * 默认值: []
   */
  columns: { type: Array as PropType<PickerColumns>, default: () => [] }
}

export type PickerViewProps = ExtractPropTypes<typeof pickerViewProps>

export type PickerViewInstance = ComponentPublicInstance<PickerViewProps, PickerViewExpose>
