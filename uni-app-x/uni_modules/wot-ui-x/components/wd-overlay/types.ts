import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 分别指定进入和离开时长，单位 ms。false/true 分别按 0/默认 300ms 处理。 */
export type OverlayDuration = number | boolean | { enter: number; leave: number }
export const overlayProps = {
  ...baseProps,
  /** 是否显示遮罩。默认值: false */
  show: { type: Boolean, default: false },
  /** 动画时长，单位 ms。默认值: 300 */
  duration: { type: [Number, Boolean, Object] as PropType<OverlayDuration>, default: 300 },
  /** 锁定背景滚动，需接入页面滚动控制。默认值: true */
  lockScroll: { type: Boolean, default: true },
  /** 当前同层兄弟中的层级。默认值: 10 */
  zIndex: { type: Number, default: 10 }
}
export type OverlayProps = ExtractPropTypes<typeof overlayProps>
