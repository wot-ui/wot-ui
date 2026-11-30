import type { ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 导航栏属性。
 * 旧版 `title/leftText/rightText` 只声明 `String`，没有运行时 default；
 * 这里保持同样的空值语义，不根据注释补默认值。
 */
export const navbarProps = {
  ...baseProps,
  /**
   * 标题文字；`title` 插槽优先。
   * 类型: string
   * 默认值: 未声明（空值时标题区不渲染文字）
   */
  title: { type: String },
  /**
   * 左侧文案；仅在没有 `capsule` 与 `left` 插槽时渲染。
   * 类型: string
   * 默认值: 未声明（空值时不渲染文字）
   */
  leftText: { type: String },
  /**
   * 右侧文案；`right` 插槽优先，也没有插槽时才渲染文字。
   * 类型: string
   * 默认值: 未声明（空值时不渲染右侧区域）
   */
  rightText: { type: String },
  /**
   * 是否显示左侧箭头。
   * 默认值: false
   */
  leftArrow: { type: Boolean, default: false },
  /**
   * 是否显示下边框。
   * 默认值: false
   */
  bordered: { type: Boolean, default: false },
  /**
   * 是否固定到顶部。
   * 默认值: false
   */
  fixed: { type: Boolean, default: false },
  /**
   * 固定到顶部时是否生成等高占位。
   * 默认值: false
   */
  placeholder: { type: Boolean, default: false },
  /**
   * 固定时的层级。
   * 默认值: 主题层级（默认 10）；显式传入优先
   */
  zIndex: { type: Number, default: undefined },
  /**
   * 是否开启顶部安全区适配；状态栏高度只计入一次。
   * 默认值: false
   */
  safeAreaInsetTop: { type: Boolean, default: false },
  /**
   * 是否禁用左侧按钮；禁用态透明度降低且不发事件。
   * 默认值: false
   */
  leftDisabled: { type: Boolean, default: false },
  /**
   * 是否禁用右侧按钮；禁用态透明度降低且不发事件。
   * 默认值: false
   */
  rightDisabled: { type: Boolean, default: false }
}

export type NavbarProps = ExtractPropTypes<typeof navbarProps>
