import type { ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'

/**
 * resize 事件携带的 viewport 六字段矩形。
 * 口径与旧版 `boundingClientRect` 一致：border box，包含 padding 与 border，
 * top/left 相对当前视口；不是 observer 的 contentRect（content box）。
 */
export interface ResizeRect {
  /** 上边界相对视口顶部的距离。 */
  top: number
  /** 下边界相对视口顶部的距离。 */
  bottom: number
  /** 左边界相对视口左侧的距离。 */
  left: number
  /** 右边界相对视口左侧的距离。 */
  right: number
  /** border box 高度。 */
  height: number
  /** border box 宽度。 */
  width: number
}

/** 组件对外事件参数；字段与旧版一致，不额外增加内部状态。 */
export type ResizeEvent = ResizeRect

export const resizeProps = {
  ...baseProps,
  /**
   * 自定义容器类名；应用在尺寸测量容器上，不改变根节点类名。
   * 默认值: ''
   */
  customContainerClass: { type: String, default: '' }
}

export type ResizeProps = ExtractPropTypes<typeof resizeProps>
