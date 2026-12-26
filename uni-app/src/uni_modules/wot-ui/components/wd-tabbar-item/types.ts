import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps, numericProp } from '../../common/props'
import type { BadgeProps } from '../wd-badge/types'

/**
 * 折叠面板子项
 */
export interface TabbarItem {
  // 唯一标识
  name: string | number
}

export const tabbarItemProps = {
  ...baseProps,
  /**
   * 标签页的标题
   */
  title: String,
  /**
   * 唯一标识符
   */
  name: numericProp,
  /**
   * 图标
   */
  icon: String,
  /**
   * 选中时的图标，未传或为空字符串时沿用 icon
   */
  activeIcon: String,
  /**
   * 图标类名前缀，用法参考 Icon 组件
   */
  iconPrefix: String,
  /**
   * CSS 图标，用法参考 Icon 组件
   */
  cssIcon: {
    type: [Boolean, String],
    default: false
  },
  /**
   * 徽标显示值
   */
  value: [Number, String] as PropType<number | string>,
  /**
   * 是否点状徽标
   */
  isDot: Boolean,
  /**
   * 徽标最大值
   */
  max: Number,
  /**
   * 徽标属性，透传给 Badge 组件
   */
  badgeProps: Object as PropType<BadgeProps>
}

export type TabbarItemProps = ExtractPropTypes<typeof tabbarItemProps>
