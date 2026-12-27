import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { BadgeProps } from '../wd-badge/types'
import type { TabbarValue } from '../wd-tabbar/types'

/**
 * TabbarItem 组件属性定义。
 * 旧版还有 iconPrefix/cssIcon 并会透传给 Icon；x Icon 尚未提供这两个能力，
 * 按本轮约定不添加不会生效的兼容 props，缺口记录在 handoff。
 */
export const tabbarItemProps = {
  ...baseProps,
  /**
   * 标签页的标题。
   * 类型: string
   * 默认值: undefined
   */
  title: String,
  /**
   * 唯一标识符；显式 0 与 '' 都有效，只有未传时才使用平台顺序索引。
   * 类型: number | string
   * 默认值: undefined
   */
  name: [String, Number] as PropType<TabbarValue>,
  /**
   * 图标名称；x Icon 目前只支持内置图标名与图片路径。
   * 类型: string
   * 默认值: undefined
   */
  icon: String,
  /**
   * 选中时的图标，未传或为空字符串时沿用 icon。
   * 类型: string
   * 默认值: undefined
   */
  activeIcon: String,
  /**
   * 徽标显示值。
   * 类型: number | string
   * 默认值: undefined
   */
  value: [Number, String] as PropType<TabbarValue>,
  /**
   * 是否点状徽标。与旧版一致，Boolean 默认 false，未传时也会覆盖 badgeProps.isDot=true。
   * 默认值: false
   */
  isDot: { type: Boolean, default: false },
  /**
   * 徽标最大值；未传时使用 badgeProps 内的值，仍缺省时补 99。
   * 类型: number
   * 默认值: undefined
   */
  max: Number,
  /**
   * 徽标属性，透传给 Badge 组件；不会修改调用者对象。
   * 类型: Partial<BadgeProps>
   * 默认值: undefined
   */
  badgeProps: Object as PropType<Partial<BadgeProps>>
}

/** TabbarItem 组件属性类型。 */
export type TabbarItemProps = ExtractPropTypes<typeof tabbarItemProps>
