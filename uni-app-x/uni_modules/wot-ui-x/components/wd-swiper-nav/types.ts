import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { DirectionType, IndicatorPositionType } from '../wd-swiper/types'

/**
 * 指示器类型。
 * 可选值: 'dots' | 'dots-bar' | 'fraction'
 */
export type SwiperIndicatorType = 'dots' | 'dots-bar' | 'fraction'

export const swiperNavProps = {
  ...baseProps,

  /**
   * 当前轮播在哪一项（下标）。
   * 默认值: 0
   */
  current: { type: Number, default: 0 },

  /**
   * 轮播滑动方向；仅影响点状指示器的排列方向。
   * 默认值: 'horizontal'
   */
  direction: { type: String as PropType<DirectionType>, default: 'horizontal' },

  /**
   * 小于这个数字不会显示导航器；与 showControls 的显示门槛相互独立。
   * 默认值: 2
   */
  minShowNum: { type: Number, default: 2 },

  /**
   * 指示器位置。
   * 默认值: 'bottom'
   */
  indicatorPosition: { type: String as PropType<IndicatorPositionType>, default: 'bottom' },

  /**
   * 是否显示两侧的控制按钮；按钮不受总项数门槛限制。
   * 默认值: false
   */
  showControls: { type: Boolean, default: false },

  /**
   * 总共的项数。
   * 默认值: 0
   */
  total: { type: Number, default: 0 },

  /**
   * 指示器类型。
   * 可选值: 'dots' | 'dots-bar' | 'fraction'
   * 默认值: 'dots'
   */
  type: { type: String as PropType<SwiperIndicatorType>, default: 'dots' }
}

/** SwiperNav 组件属性类型。 */
export type SwiperNavProps = ExtractPropTypes<typeof swiperNavProps>
