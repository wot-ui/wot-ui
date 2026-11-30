import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 选项以对象为公开契约；运行时保留旧版 primitive 兜底，但不写入公共类型。 */
export type DropMenuItemOption = Record<string, any>

/** 菜单项值；空字符串和 0 都是有效值，比较一律使用 `===`。 */
export type DropMenuItemValue = string | number

export type DropMenuItemBeforeToggleOption = {
  /** true 打开下拉菜单，false 关闭下拉菜单。 */
  status: boolean
}

/** 打开/关闭前钩子；返回 false、reject 或抛错都阻止本次切换。 */
export type DropMenuItemBeforeToggle = (option: DropMenuItemBeforeToggleOption) => boolean | Promise<boolean>

export type DropMenuItemChange = {
  value: DropMenuItemValue
  selectedItem: DropMenuItemOption | string | number
}

export const dropMenuItemProps = {
  ...baseProps,
  /**
   * 当前选中项对应选中的 value。无默认值，未传时标题按 title 或空态显示。
   * 类型: string | number
   */
  modelValue: [String, Number] as PropType<DropMenuItemValue>,
  /**
   * 列表数据，对应数据结构 [{label: '标题', value: '0', tip: '提示文字'}]。
   * 类型: array
   * 默认值: []
   */
  options: { type: Array as PropType<DropMenuItemOption[]>, default: () => [] },
  /**
   * 禁用菜单。阻止选项选择和标题点击，但保留旧版 expose.open 不检查 disabled 的区分。
   * 类型: boolean
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 选中项图标名称。
   * 类型: string
   * 默认值: 'check'
   */
  iconName: { type: String, default: 'check' },
  /**
   * 菜单标题；非空时优先于选项匹配。
   * 类型: string
   */
  title: String,
  /**
   * 菜单图标。
   * 类型: string
   * 默认值: 'caret-down'
   */
  icon: { type: String, default: 'caret-down' },
  /**
   * 菜单图标大小。
   * 类型: number | string
   */
  iconSize: [String, Number] as PropType<string | number>,
  /**
   * 打开/关闭前钩子。
   * 类型: (option: { status: boolean }) => boolean | Promise<boolean>
   */
  beforeToggle: Function as PropType<DropMenuItemBeforeToggle>,
  /**
   * 选项对象中 value 对应的 key。
   * 类型: string
   * 默认值: 'value'
   */
  valueKey: { type: String, default: 'value' },
  /**
   * 选项对象中展示文本对应的 key。
   * 类型: string
   * 默认值: 'label'
   */
  labelKey: { type: String, default: 'label' },
  /**
   * 选项对象中说明对应的 key。
   * 类型: string
   * 默认值: 'tip'
   */
  tipKey: { type: String, default: 'tip' },
  /**
   * 自定义下拉菜单 popup 样式类。
   * 类型: string
   * 默认值: ''
   */
  customPopupClass: { type: String, default: '' },
  /**
   * 自定义下拉菜单 popup 样式。
   * 类型: string
   * 默认值: ''
   */
  customPopupStyle: { type: String, default: '' },
  /**
   * 弹出层高度；设置后取该值，否则按可用高度的 80% 计算。
   * 类型: string
   * 默认值: ''
   */
  popupHeight: { type: String, default: '' },
  /**
   * 是否从页面中脱离出来。开启后遮罩和面板一起外移到页面宿主。
   * 类型: boolean
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false }
}

/** 菜单项属性类型。 */
export type DropMenuItemProps = ExtractPropTypes<typeof dropMenuItemProps>

/** 兼容旧版导出拼写；新代码使用 dropMenuItemProps。 */
export const dorpMenuItemProps = dropMenuItemProps

/** 旧版公开实例方法。 */
export type DropMenuItemExpose = {
  getShowPop: () => boolean
  open: () => void
  close: () => void
  toggle: () => void
}

export type DropMenuItemInstance = ComponentPublicInstance<DropMenuItemProps, DropMenuItemExpose>
