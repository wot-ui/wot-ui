import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { BadgeProps } from '../wd-badge/types'

/**
 * 页面跳转方式。
 */
export type LinkType = 'navigateTo' | 'switchTab' | 'reLaunch' | 'redirectTo'

/**
 * GridItem 组件属性定义。
 * 旧版 iconPrefix / cssIcon 依赖的 Icon 能力在 x 中不存在，本轮不提供无效兼容 prop，改用 icon 插槽。
 */
export const gridItemProps = {
  ...baseProps,
  /**
   * GridItem 下方文字的外部类名，不作为任意 style 字符串。
   * 默认值: ''
   */
  customText: { type: String, default: '' },
  /**
   * GridItem 上方图标的外部类名，不作为任意 style 字符串。
   * 默认值: ''
   */
  customIcon: { type: String, default: '' },
  /**
   * 文字。
   * 类型: string
   */
  text: String,
  /**
   * 点击后跳转的链接地址。
   * 类型: string
   */
  url: String,
  /**
   * 页面跳转方式。
   * 可选值: 'navigateTo' | 'switchTab' | 'reLaunch' | 'redirectTo'
   * 默认值: 'navigateTo'
   */
  linkType: { type: String as PropType<LinkType>, default: 'navigateTo' },
  /**
   * 图标名称，可选值见 wd-icon 组件。
   * 默认值: ''
   */
  icon: { type: String, default: '' },
  /**
   * 图标颜色。
   * 类型: string
   */
  iconColor: String,
  /**
   * 徽标显示值。
   * 类型: string | number
   */
  value: [String, Number] as PropType<string | number>,
  /**
   * 是否点状徽标；未传时也会以 false 覆盖 badgeProps.isDot。
   * 默认值: false
   */
  isDot: { type: Boolean, default: false },
  /**
   * 徽标最大值，缺省补 99。
   * 类型: number
   */
  max: Number,
  /**
   * 徽标属性，透传给 x 版 Badge 组件。
   * 类型: Partial<BadgeProps>
   */
  badgeProps: Object as PropType<Partial<BadgeProps>>,
  /**
   * 是否超出隐藏，显示省略号。
   * 默认值: false
   */
  ellipsis: { type: Boolean, default: false }
}

/**
 * GridItem 组件属性类型。
 */
export type GridItemProps = ExtractPropTypes<typeof gridItemProps>
