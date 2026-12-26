import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 图标渲染模式：
 * - `icon`：内置图标名或图片路径，交给 wd-icon（x 仅有 name/color/size）；
 * - `class`：旧版 classPrefix/cssIcon 的 CSS 类图标，只有 Web/H5 使用者全局样式能命中。
 */
export type SlideVerifyIconMode = 'icon' | 'class'

/**
 * 滑块验证属性定义，逐项保留旧 wd-slide-verify 的公开 props。
 * 默认值、空字符串回落与旧版一致；新增的只是类型收敛，不新增能力。
 */
export const slideVerifyProps = {
  ...baseProps,

  /**
   * 距离终点的容错范围（px）。有可滑动行程时，仅正无穷允许在起点通过。
   * 与旧版一致：0 表示必须精确到达终点；负数或 NaN 永远不会通过（不修改正常值语义）。
   * 默认值: 10
   */
  tolerance: { type: Number, default: 10 },

  /**
   * 提示文字；空字符串回落到内置“向右滑动验证”。
   * 默认值: ''
   */
  text: { type: String, default: '' },

  /**
   * 拖动中的提示文字，未设置或为空时沿用初始提示。
   */
  slideText: String,

  /**
   * 验证成功提示文字；空字符串回落到内置“验证通过”。
   * 默认值: ''
   */
  successText: { type: String, default: '' },

  /**
   * 是否禁用；禁用时既不开始拖动也不判定成功。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },

  /**
   * 背景颜色；按旧版 `background` 简写落盘，可传具体颜色值。
   */
  backgroundColor: String,

  /**
   * 激活（已滑过）区域的背景颜色；位置为 0 时旧版强制透明。
   */
  activeBackgroundColor: String,

  /**
   * 滑块图标名称；也支持图片路径。
   * 默认值: 'double-right'
   */
  icon: { type: String, default: 'double-right' },

  /**
   * 成功图标名称；也支持图片路径。
   * 默认值: 'check-circle-fill'
   */
  successIcon: { type: String, default: 'check-circle-fill' },

  /**
   * 图标类名前缀；非默认 'wd-icon' 时按 CSS 类图标处理（仅 Web/H5 可命中）。
   */
  iconPrefix: String,

  /**
   * CSS 图标：true 时 name 直接作为 class，字符串时该字符串即 class。
   * 默认值: false
   */
  cssIcon: { type: [Boolean, String] as PropType<boolean | string>, default: false },

  /**
   * 图标大小；未设置时沿用组件旧的 20px。
   */
  iconSize: [String, Number] as PropType<string | number>,

  /**
   * 成功图标大小；未设置时沿用组件旧的 20px。
   */
  successIconSize: [String, Number] as PropType<string | number>
}

export type SlideVerifyProps = ExtractPropTypes<typeof slideVerifyProps>

/** 公开方法：init 重新实测尺寸，reset 清状态并清旧计时器。 */
export type SlideVerifyExpose = {
  /**
   * 重新实测容器尺寸；隐藏、0 尺寸或布局变化后调用。
   * 并发调用只提交最新结果，卸载或超时也会结束 Promise。
   */
  init: () => Promise<void>
  /**
   * 重置验证组件到初始状态。
   */
  reset: () => void
}

/** 成功/失败事件均无 payload，与旧版一致。 */
export type SlideVerifyEmits = {
  /** 验证成功事件 */
  success: []
  /** 验证失败事件 */
  fail: []
}

export type SlideVerifyInstance = ComponentPublicInstance<SlideVerifyProps, SlideVerifyExpose>
