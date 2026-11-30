import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 浮动按钮类型。 */
export type FabType = 'primary' | 'success' | 'info' | 'warning' | 'danger'

/** 浮动按钮八个停靠位置。 */
export type FabPosition = 'left-top' | 'right-top' | 'left-bottom' | 'right-bottom' | 'left-center' | 'right-center' | 'top-center' | 'bottom-center'

/** 菜单弹出方向；拖动吸边后组件会把内部方向改为贴合屏幕的一侧。 */
export type FabDirection = 'top' | 'right' | 'bottom' | 'left'

/** 距屏幕四边的间距；未提供的边使用 16，显式 0 有效。 */
export type FabGap = Partial<Record<FabDirection, number>>

export const fabProps = {
  ...baseProps,

  /**
   * 是否激活展开菜单。
   * 类型: boolean
   * 默认值: false
   */
  active: { type: Boolean, default: false },

  /**
   * 按钮类型。
   * 可选值: 'primary' | 'success' | 'info' | 'warning' | 'danger'
   * 默认值: 'primary'
   */
  type: { type: String as PropType<FabType>, default: 'primary' },

  /**
   * 悬浮按钮位置。
   * 可选值: 'left-top' | 'right-top' | 'left-bottom' | 'right-bottom' | 'left-center' | 'right-center' | 'top-center' | 'bottom-center'
   * 默认值: 'right-bottom'
   */
  position: { type: String as PropType<FabPosition>, default: 'right-bottom' },

  /**
   * 菜单弹出方向。
   * 可选值: 'top' | 'right' | 'bottom' | 'left'
   * 默认值: 'top'
   */
  direction: { type: String as PropType<FabDirection>, default: 'top' },

  /**
   * 是否禁用默认触发器；只阻止默认 trigger 的点击，不限制公开 open/close，也不阻止拖动。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },

  /**
   * 未展开时的图标名称。
   * 默认值: 'plus'
   */
  inactiveIcon: { type: String, default: 'plus' },

  /**
   * 展开时的图标名称。
   * 默认值: 'close'
   */
  activeIcon: { type: String, default: 'close' },

  /**
   * 自定义同层层级。
   * 默认值: 99
   */
  zIndex: { type: Number, default: undefined },

  /**
   * 是否可拖动；拖动结束后按触发器中心吸附左右边缘。
   * 默认值: false
   */
  draggable: { type: Boolean, default: false },

  /**
   * 距离屏幕四边的间距，未提供的边默认 16，显式 0 有效。
   * 默认值: {}
   */
  gap: {
    type: Object as PropType<FabGap>,
    default: () => ({})
  },

  /**
   * 点击默认触发器时是否展开菜单；false 时点击只派发 click。
   * 默认值: true
   */
  expandable: { type: Boolean, default: true }
}

export type FabProps = ExtractPropTypes<typeof fabProps>

/** 组件暴露的方法；不受 disabled 限制。 */
export interface FabExpose {
  /** 展开菜单，并派发 update:active(true)。 */
  open: () => void
  /** 收起菜单，并派发 update:active(false)。 */
  close: () => void
}

/** 组件实例类型。 */
export type FabInstance = ComponentPublicInstance<FabProps, FabExpose>
