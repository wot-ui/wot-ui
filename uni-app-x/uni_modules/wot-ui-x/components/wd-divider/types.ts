import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 内容位置。 */
export type DividerPosition = 'center' | 'left' | 'right'

/** 旧库保留的方向类型；当前组件只暴露 vertical 布尔属性。 */
export type DividerDirection = 'horizontal' | 'vertical'

export const dividerProps = {
  ...baseProps,
  /**
   * 内容文字颜色，须为具体颜色值；分割线颜色不随该属性变化（沿用旧版行为）。
   * 类型: string
   */
  color: String,
  /**
   * 内容位置。
   * 可选值: 'left' | 'right' | 'center'
   * 默认值: 'center'
   */
  contentPosition: { type: String as PropType<DividerPosition>, default: 'center' },
  /**
   * 是否显示为虚线。
   * 默认值: false
   */
  dashed: Boolean,
  /**
   * 是否为垂直分割线，垂直模式下默认插槽不生效。
   * 默认值: false
   */
  vertical: { type: Boolean, default: false },
  /**
   * 是否显示为 0.5px 的线。
   * 默认值: true
   */
  hairline: { type: Boolean, default: true }
}

export type DividerProps = ExtractPropTypes<typeof dividerProps>
