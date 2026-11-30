import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 必填星号位置。 */
export type CellAsteriskPosition = 'start' | 'end'

/** 单元格布局方式。 */
export type CellLayout = 'horizontal' | 'vertical'

/** 右侧内容对齐方式。 */
export type CellValueAlign = 'left' | 'right' | 'center'

/** 箭头方向。 */
export type CellArrowDirection = 'left' | 'up' | 'down' | 'right'

/** 单元格尺寸。 */
export type CellSize = 'large'

export const cellProps = {
  ...baseProps,
  /**
   * 左侧标题。
   * 类型: string
   */
  title: String,
  /**
   * 右侧内容，数字 0 正常显示。
   * 类型: string | number
   * 默认值: ''
   */
  value: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 占位符，仅在 value 为空且没有默认插槽时显示。
   * 类型: string
   */
  placeholder: String,
  /**
   * 前置图标名称，沿用 x Icon 的内置图标名或图片路径。
   * 类型: string
   */
  prefixIcon: String,
  /**
   * 后置图标名称，沿用 x Icon 的内置图标名或图片路径。
   * 类型: string
   */
  suffixIcon: String,
  /**
   * 图标尺寸，数字按 px 处理；留空时使用 cell-icon-size。
   * 类型: string | number
   */
  iconSize: [String, Number] as PropType<string | number>,
  /**
   * 标题下方的描述信息。
   * 类型: string
   */
  label: String,
  /**
   * 点击后跳转的链接地址，仅 isLink 为 true 时生效。
   * 类型: string
   */
  to: String,
  /**
   * 跳转时是否替换当前页面历史。
   * 默认值: false
   */
  replace: { type: Boolean, default: false },
  /**
   * 是否开启点击反馈。
   * 默认值: false
   */
  clickable: { type: Boolean, default: false },
  /**
   * 是否展示右侧箭头并开启点击反馈。
   * 默认值: false
   */
  isLink: { type: Boolean, default: false },
  /**
   * 单元格尺寸。
   * 可选值: 'large'
   */
  size: String as PropType<CellSize>,
  /**
   * 是否显示内边框；未设置时继承 CellGroup。
   * 默认值: 继承自 CellGroup
   */
  border: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 左侧标题宽度，显式 0 会保留。
   * 类型: string | number
   */
  titleWidth: [String, Number] as PropType<string | number>,
  /**
   * 是否垂直居中；未设置时继承 CellGroup。
   * 默认值: 继承自 CellGroup
   */
  center: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 是否显示表单必填星号。
   * 默认值: false
   */
  required: { type: Boolean, default: false },
  /**
   * 单元格布局方式；未设置时继承 CellGroup。
   * 可选值: 'horizontal' | 'vertical'
   */
  layout: String as PropType<CellLayout>,
  /**
   * 右侧内容对齐方式；未设置时继承 CellGroup。
   * 可选值: 'left' | 'right' | 'center'
   */
  valueAlign: String as PropType<CellValueAlign>,
  /**
   * 是否超出隐藏并显示省略号。
   * 默认值: false
   */
  ellipsis: { type: Boolean, default: false },
  /**
   * 是否启用 title 插槽。
   * 默认值: true
   */
  useTitleSlot: { type: Boolean, default: true },
  /**
   * 是否启用 label 插槽。
   * 默认值: true
   */
  useLabelSlot: { type: Boolean, default: true },
  /**
   * 必填星号位置。
   * 可选值: 'start' | 'end'
   * 默认值: 'start'
   */
  asteriskPosition: { type: String as PropType<CellAsteriskPosition>, default: 'start' },
  /**
   * 是否隐藏必填星号。
   * 默认值: false
   */
  hideAsterisk: { type: Boolean, default: false },
  /**
   * 箭头方向，仅在 isLink 为 true 时生效。
   * 可选值: 'left' | 'up' | 'down' | 'right'
   * 默认值: 'right'
   */
  arrowDirection: { type: String as PropType<CellArrowDirection>, default: 'right' },
  /**
   * 前置图标自定义样式类。
   * 默认值: ''
   */
  customPrefixClass: { type: String, default: '' },
  /**
   * 后置图标自定义样式类。
   * 默认值: ''
   */
  customSuffixClass: { type: String, default: '' },
  /**
   * label 自定义样式类。
   * 默认值: ''
   */
  customLabelClass: { type: String, default: '' },
  /**
   * value 自定义样式类。
   * 默认值: ''
   */
  customValueClass: { type: String, default: '' },
  /**
   * title 自定义样式类。
   * 默认值: ''
   */
  customTitleClass: { type: String, default: '' }
}

export type CellProps = ExtractPropTypes<typeof cellProps>
