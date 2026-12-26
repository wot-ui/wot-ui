import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 单选项可承载的值；选中关系按严格相等比较，`0`、`'0'`、`false` 互不相等。 */
export type RadioValue = string | number | boolean

/** 单选框形态。 */
export type RadioType = 'dot' | 'circle' | 'square' | 'button'

/** 图标相对文案的位置。 */
export type RadioPlacement = 'left' | 'right'

/** 排列方向；在 Group 内决定子项占整行还是与相邻项同排。 */
export type RadioDirection = 'horizontal' | 'vertical'

export const radioProps = {
  ...baseProps,
  /**
   * 选中时写入 RadioGroup.modelValue 的值。
   * 类型: string | number | boolean
   */
  value: { type: [String, Number, Boolean] as PropType<RadioValue>, required: true },
  /**
   * 单选框类型；未设置时继承 RadioGroup。
   * 可选值: 'circle' | 'square' | 'dot' | 'button'
   * 默认值: 继承自 RadioGroup
   */
  type: String as PropType<RadioType>,
  /**
   * 选中状态的颜色；未设置时继承 RadioGroup，再由组件令牌兜底。
   * 类型: string
   * 默认值: 继承自 RadioGroup
   */
  checkedColor: String,
  /**
   * 未选中状态的颜色；未设置时继承 RadioGroup，再由组件令牌兜底。
   * 类型: string
   * 默认值: 继承自 RadioGroup
   */
  uncheckedColor: String,
  /**
   * 是否禁用；显式 false 可覆盖 RadioGroup 的禁用配置。
   * 类型: boolean
   * 默认值: 继承自 RadioGroup
   */
  disabled: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 是否只读；显式 false 可覆盖 RadioGroup 的只读配置。
   * 类型: boolean
   * 默认值: 继承自 RadioGroup
   */
  readonly: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 排列方向；显式设置优先于 RadioGroup。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 继承组的显式方向，均未指定时 button 横排，其他类型纵排
   */
  direction: String as PropType<RadioDirection>,
  /**
   * 图标位置；显式设置优先于 RadioGroup。
   * 可选值: 'left' | 'right'
   * 默认值: 继承自 RadioGroup
   */
  placement: String as PropType<RadioPlacement>,
  /**
   * 文案节点的外部样式类。
   * 类型: string
   * 默认值: ''
   */
  customLabelClass: String
}

export type RadioProps = ExtractPropTypes<typeof radioProps>
