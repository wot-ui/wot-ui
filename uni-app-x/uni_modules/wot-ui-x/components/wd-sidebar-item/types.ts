import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { BadgeProps } from '../wd-badge/types'
import type { SidebarValue } from '../wd-sidebar/types'

/** SidebarItem 组件属性定义；label/value 必填，isDot 未传时保持 undefined 以便不覆盖 badgeProps。 */
export const sidebarItemProps = {
  ...baseProps,
  /**
   * 当前选项标题。
   * 类型: string
   */
  label: { type: String, required: true as const },
  /** 当前选项的值，唯一标识；数字与数字字符串是不同的身份。 */
  value: { type: [Number, String] as PropType<SidebarValue>, required: true as const },
  /**
   * 徽标显示值。
   * 类型: string | number
   */
  badge: [String, Number] as PropType<string | number>,
  /**
   * 徽标属性，透传给 Badge 组件；不会修改调用者对象。
   * 类型: Partial<BadgeProps>
   */
  badgeProps: Object as PropType<Partial<BadgeProps>>,
  /**
   * 图标名称；x Icon 目前只支持内置图标名与图片路径。
   * 类型: string
   */
  icon: String,
  /**
   * 图标类名前缀。旧版透传给 Icon；x Icon 尚未提供该能力，传入不生效（见 handoff）。
   * 类型: string
   */
  iconPrefix: String,
  /**
   * CSS 图标。旧版透传给 Icon；x Icon 尚未提供该能力，传入不生效（见 handoff）。
   * 类型: boolean | string
   * 默认值: false
   */
  cssIcon: { type: [Boolean, String] as PropType<boolean | string>, default: false },
  /**
   * 是否点状徽标；未传时不覆盖 badgeProps 内的值。
   * 类型: boolean
   * 默认值: undefined
   */
  isDot: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 徽标最大值；未传时使用 badgeProps 内的值，仍缺省时补 99。
   * 类型: number
   */
  max: Number,
  /**
   * 是否禁用。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false }
}

/** SidebarItem 组件属性类型。 */
export type SidebarItemProps = ExtractPropTypes<typeof sidebarItemProps>
