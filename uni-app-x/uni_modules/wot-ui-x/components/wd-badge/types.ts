import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 徽标类型。 */
export type BadgeType = 'primary' | 'success' | 'warning' | 'danger' | 'info'
/** 徽标形状。 */
export type BadgeShape = 'circle' | 'square' | 'bubble'

export const badgeProps = {
  ...baseProps,
  /**
   * 徽标形状。
   * 可选值: 'circle' | 'square' | 'bubble'
   * 默认值: 'circle'
   */
  shape: { type: String as PropType<BadgeShape>, default: 'circle' },
  /**
   * 显示值；数字与数字字符串不做等价处理。
   * 默认值: undefined
   */
  value: [String, Number] as PropType<string | number>,
  /**
   * 当数值为 0 时是否展示徽标。
   * 默认值: false
   */
  showZero: { type: Boolean, default: false },
  /**
   * 背景颜色，覆盖类型推导出的背景色。
   * 默认值: undefined
   */
  bgColor: String,
  /**
   * 最大值，仅在 value 为 Number 时生效，超出显示 `{max}+`。
   * 默认值: undefined
   */
  max: Number,
  /**
   * 是否为点状标注。
   * 默认值: false
   */
  isDot: Boolean,
  /**
   * 是否隐藏徽标。
   * 默认值: false
   */
  hidden: Boolean,
  /**
   * 徽标类型。
   * 可选值: 'primary' | 'success' | 'warning' | 'danger' | 'info'
   * 默认值: undefined（按 danger 色板渲染）
   */
  type: String as PropType<BadgeType>,
  /**
   * 为正时角标向下偏移对应的像素。
   * 默认值: undefined
   */
  top: [String, Number] as PropType<string | number>,
  /**
   * 为正时角标向左偏移对应的像素。
   * 默认值: undefined
   */
  right: [String, Number] as PropType<string | number>,
  /**
   * 是否显示白色描边。
   * 默认值: false
   */
  border: { type: Boolean, default: false }
}
export type BadgeProps = ExtractPropTypes<typeof badgeProps>
