import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 回到顶部按钮形状。
 * 可选值: 'circle' | 'square'
 */
export type BacktopShape = 'circle' | 'square'

/**
 * 回到顶部组件属性定义。
 *
 * 与旧库保持一致：没有自定义事件、没有暴露方法，也不提供滚动容器替换能力；
 * 点击固定调用 `uni.pageScrollTo`，因此本组件只适用于页面自身滚动。
 */
export const backtopProps = {
  ...baseProps,
  /**
   * 页面滚动距离，单位 px。
   * 类型: number（必填）
   */
  scrollTop: { type: Number, required: true as const },
  /**
   * 按钮文本；留空时只显示图标。
   * 类型: string
   */
  text: String,
  /**
   * 滚动距离严格大于该值时显示按钮，等于时不显示，单位 px。
   * 默认值: 300
   */
  top: { type: Number, default: 300 },
  /**
   * 返回顶部的滚动时长，单位 ms；显式 0 表示无动画。
   * 默认值: 100
   */
  duration: { type: Number, default: 100 },
  /**
   * 同层层级，内联覆盖旧样式的 100；显式 0 有效。
   * 默认值: 10
   */
  zIndex: { type: Number, default: 10 },
  /**
   * 自定义图标样式；其中 color / font-size 会解析后传给 Icon 的公开属性。
   * 默认值: ''
   */
  iconStyle: { type: String, default: '' },
  /**
   * 按钮形状。
   * 可选值: 'circle' | 'square'
   * 默认值: 'circle'
   */
  shape: { type: String as PropType<BacktopShape>, default: 'circle' },
  /**
   * 距离屏幕底部的距离，单位 px；显式 0 有效。
   * 默认值: 100
   */
  bottom: { type: Number, default: 100 },
  /**
   * 距离屏幕右侧的距离，单位 px；显式 0 有效。
   * 默认值: 20
   */
  right: { type: Number, default: 20 }
}

/** 回到顶部组件属性类型。 */
export type BacktopProps = ExtractPropTypes<typeof backtopProps>
