import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { PickerColumns, PickerOption, PickerValue } from '../wd-picker-view/types'

/**
 * 旧版展示格式化函数类型。
 *
 * 保留导出以兼容类型引用；本版 Picker 没有运行时 `displayFormat` prop，
 * 展示文案仍由使用方在 `confirm` 处理器中自行格式化。
 */
export type PickerDisplayFormat = (item: PickerOption | PickerOption[], vl: { valueKey: string; labelKey: string }) => string

/** 确认前校验；接收确认时的值快照。 */
export type PickerBeforeConfirm = (value: PickerValue[]) => boolean | Promise<boolean>

/** confirm 事件载荷。 */
export interface PickerConfirmPayload {
  /** 提交的值快照。 */
  value: PickerValue[]
  /** 提交的选中项快照。 */
  selectedItems: PickerOption[]
}

/** 组件暴露方法。 */
export type PickerExpose = {
  /** 打开选择器；会从 props 重置草稿与列。 */
  open: () => void
  /** 关闭选择器；等同于点击取消。 */
  close: () => void
}

/** 组件事件。 */
export interface PickerEmits {
  confirm: [payload: PickerConfirmPayload]
  open: []
  cancel: []
  'update:modelValue': [value: PickerValue[]]
  'update:visible': [value: boolean]
}

export const pickerProps = {
  ...baseProps,
  /**
   * PickerView 外部自定义样式类。
   * 默认值: ''
   */
  customViewClass: { type: String, default: '' },
  /**
   * 弹出层标题。
   */
  title: String,
  /**
   * 取消按钮文案；留空使用“取消”。
   */
  cancelButtonText: String,
  /**
   * 确认按钮文案；留空使用当前语言的默认文案。
   */
  confirmButtonText: String,
  /**
   * 确定前校验函数，接收值快照，返回 boolean 或 Promise<boolean>。
   */
  beforeConfirm: Function as PropType<PickerBeforeConfirm>,
  /**
   * 点击蒙层是否关闭。
   * 默认值: true
   */
  closeOnClickModal: { type: Boolean, default: true },
  /**
   * 底部安全区内边距；x Popup 没有该能力，由 Picker 自己补齐。
   * 默认值: true
   */
  safeAreaInsetBottom: { type: Boolean, default: true },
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
   * 是否开启级联模式。
   * 默认值: false
   */
  cascade: { type: Boolean, default: false },
  /**
   * 选项对象中 children 对应的键名。
   * 默认值: 'children'
   */
  childrenKey: { type: String, default: 'children' },
  /**
   * 选中项。
   * 默认值: []
   */
  modelValue: { type: Array as PropType<PickerValue[]>, default: () => [] },
  /**
   * 选择器数据。
   * 默认值: []
   */
  columns: { type: Array as PropType<PickerColumns>, default: () => [] },
  /**
   * 自定义层级。
   * 默认值: 15
   */
  zIndex: { type: Number, default: 15 },
  /**
   * 是否手指松开时立即触发 change。uni-app x 官方 picker-view 表未列出该属性，
   * 这里保留声明与原样透传，生效情况需分端核验。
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

export type PickerProps = ExtractPropTypes<typeof pickerProps>

export type PickerInstance = ComponentPublicInstance<PickerProps, PickerExpose>
