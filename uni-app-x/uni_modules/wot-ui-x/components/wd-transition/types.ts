import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 首批单动画名称；方向沿用旧库进入时的来源方向。 */
export type TransitionName =
  | 'fade'
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'zoom-out'
/** 单位 ms；false 禁用动画，true 使用默认 300ms。 */
export type TransitionDuration = number | boolean | { enter: number; leave: number }
export const transitionProps = {
  ...baseProps,
  /** 是否显示。默认值: false */
  show: { type: Boolean, default: false },
  /** 单动画名称。默认值: fade；暂不支持数组组合。 */
  name: { type: String as PropType<TransitionName>, default: 'fade' },
  /** 进出动画时长。默认值: 300 */
  duration: { type: [Number, Boolean, Object] as PropType<TransitionDuration>, default: 300 },
  /** 首次展示前不创建内容；首次展示后保留。默认值: false */
  lazyRender: { type: Boolean, default: false },
  /** 离场后 display:none；沿用旧库语义，不销毁插槽实例。默认值: true */
  destroy: { type: Boolean, default: true },
  /** 阻止自身区域的触摸移动，不等于全页滚动锁。默认值: false */
  disableTouchMove: { type: Boolean, default: false }
}
export type TransitionProps = ExtractPropTypes<typeof transitionProps>
