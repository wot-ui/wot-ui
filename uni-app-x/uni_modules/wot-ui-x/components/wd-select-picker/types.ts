import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

export type SelectPickerType = 'checkbox' | 'radio'
export type SelectPickerOptionValue = string | number | boolean
export type SelectPickerValue = SelectPickerOptionValue | SelectPickerOptionValue[] | undefined
export type SelectPickerOption = Record<string, any>
export interface SelectPickerOptionContentSlotProps {
  /** 原始选项对象（来自 columns，不受搜索拆分影响）。 */
  option: SelectPickerOption
  /** 当前选项在筛选结果列表中的索引（虚拟窗口下仍为筛选结果中的真实索引）。 */
  index: number
  /** 当前选项在草稿选择中的选中状态。 */
  selected: boolean
  /** 当前选项是否处于禁用状态（含选项自身 disabled 及多选 min/max 约束）。 */
  disabled: boolean
}
export type SelectPickerBeforeConfirm = (value: SelectPickerValue) => boolean | Promise<boolean>
export interface SelectPickerConfirmPayload {
  value: SelectPickerValue
  selectedItems: SelectPickerOption | SelectPickerOption[]
}

export const selectPickerProps = {
  ...baseProps,
  /** 弹层标题，空值使用“请选择”。 */
  title: String,
  /** 单/复选框选中颜色。 */
  checkedColor: String,
  /** 多选最少数量，默认 0。 */
  min: { type: Number, default: 0 },
  /** 多选最多数量，0 表示不限。 */
  max: { type: Number, default: 0 },
  /** 加载中禁止选项与确认操作。 */
  loading: { type: Boolean, default: false },
  /** 加载图标颜色。 */
  loadingColor: { type: String, default: '#4D80F0' },
  /** 点击遮罩关闭，默认 true。 */
  closeOnClickModal: { type: Boolean, default: true },
  /** 可省略或传 undefined，默认 undefined；多选为数组，单选为 string/number/boolean，严格区分 0、false 和空字符串。 */
  modelValue: { type: [String, Number, Boolean, Array] as PropType<SelectPickerValue>, default: undefined },
  /** 一维选项数组；disabled=true 的项不可选择。 */
  columns: { type: Array as PropType<SelectPickerOption[]>, default: () => [] },
  /** 选择类型，默认 checkbox。 */
  type: { type: String as PropType<SelectPickerType>, default: 'checkbox' },
  /** 选项值的字段名。 */
  valueKey: { type: String, default: 'value' },
  /** 选项文本的字段名。 */
  labelKey: { type: String, default: 'label' },
  /** 确认文案，空值使用“确认”。 */
  confirmButtonText: String,
  /** 确认前校验，false/拒绝/抛错不提交；过期异步结果不提交。 */
  beforeConfirm: Function as PropType<SelectPickerBeforeConfirm>,
  /** 弹层层级。 */
  zIndex: { type: Number, default: 15 },
  /** 底部安全区。 */
  safeAreaInsetBottom: { type: Boolean, default: true },
  /** 本地文本搜索，默认 false。 */
  filterable: { type: Boolean, default: false },
  /** 搜索占位文案，空值使用“搜索”。 */
  filterPlaceholder: String,
  /** 每次入场后将不可见的首个选中项滚到可见区。 */
  scrollIntoView: { type: Boolean, default: true },
  /** 启用固定行高窗口；Android/iOS/微信完整渲染固定高度行，多行不定高内容保持默认 false。 */
  virtual: { type: Boolean, default: false },
  /** virtual 模式下每行含内边距的高度（px），默认 48。 */
  virtualItemHeight: { type: Number, default: 48 },
  /** 滚动内容区的外部样式类。 */
  customContentClass: { type: String, default: '' },
  /** 单选是否显示确认按钮；多选始终显示。 */
  showConfirm: { type: Boolean, default: true },
  /** 请求页面级外移；需要在当前页面接入 providePagePortal。 */
  rootPortal: { type: Boolean, default: false },
  /** 受控弹窗显示状态。 */
  visible: { type: Boolean, default: false }
}

export type SelectPickerProps = ExtractPropTypes<typeof selectPickerProps>
export interface SelectPickerExpose {
  /** 从外部 modelValue 打开新的选择会话。 */
  open: () => void
  /** 取消当前草稿并关闭。 */
  close: () => void
}
export type SelectPickerInstance = ComponentPublicInstance<SelectPickerProps, SelectPickerExpose>
