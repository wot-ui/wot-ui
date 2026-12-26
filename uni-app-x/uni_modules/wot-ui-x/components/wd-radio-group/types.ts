import type { ExtractPropTypes, InjectionKey, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { RadioDirection, RadioPlacement, RadioType, RadioValue } from '../wd-radio/types'

export const radioGroupProps = {
  ...baseProps,
  /**
   * 当前选中的值，与子项 value 严格相等时选中；allowUncheck 取消后为 null。
   * 类型: string | number | boolean | null
   */
  modelValue: [String, Number, Boolean] as PropType<RadioValue | null>,
  /**
   * 单选框类型。
   * 可选值: 'circle' | 'square' | 'dot' | 'button'
   * 默认值: 'circle'
   */
  type: { type: String as PropType<RadioType>, default: 'circle' },
  /**
   * 选中状态的颜色。
   * 类型: string
   */
  checkedColor: String,
  /**
   * 未选中状态的颜色。
   * 类型: string
   */
  uncheckedColor: String,
  /**
   * 是否禁用整组单选框。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 是否只读；只读时仍展示选中值，但不响应点击切换。
   * 默认值: false
   */
  readonly: { type: Boolean, default: false },
  /**
   * 图标位置。
   * 可选值: 'left' | 'right'
   * 默认值: 'left'
   */
  placement: { type: String as PropType<RadioPlacement>, default: 'left' },
  /**
   * 排列方向；horizontal 时子项与相邻项同排，vertical 时子项占整行。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 未指定时按子项实际类型决定，button 横排，其他类型纵排
   */
  direction: { type: String as PropType<RadioDirection>, default: 'vertical' },
  /**
   * 是否允许再次点击已选中项取消选中；取消时输出 null。
   * 默认值: false
   */
  allowUncheck: { type: Boolean, default: false }
}

// 组件保留未传方向的状态，公开配置与注入值仍使用原有的 vertical 默认值。
export const radioGroupInputProps = { ...radioGroupProps, direction: radioGroupProps.direction.type }

export type RadioGroupProps = ExtractPropTypes<typeof radioGroupProps>

/** 仅向子项提供就近的公开配置与提交方法，不注册子项、不参与顺序。 */
export interface RadioGroupProvide {
  props: Readonly<RadioGroupProps>
  hasDirection?: () => boolean
  updateValue: (value: RadioValue | null) => void
}

export const radioGroupKey: InjectionKey<RadioGroupProvide> = Symbol('wd-radio-group')
