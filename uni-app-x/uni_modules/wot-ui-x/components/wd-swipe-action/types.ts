import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 滑动操作状态：左侧展开、收起、右侧展开。 */
export type SwipeActionStatus = 'left' | 'close' | 'right'

/** 触发关闭的原因。 */
export type SwipeActionReason = 'click' | 'swipe' | 'value'

/** 关闭/点击位置；inside 表示内容区。 */
export type SwipeActionPosition = SwipeActionStatus | 'inside'

/**
 * 关闭前拦截。
 * 返回真值或 Promise<真值> 才允许关闭；返回假值、抛错或异步拒绝均保持展开。
 */
export type SwipeActionBeforeClose = (reason: SwipeActionReason, position: SwipeActionPosition) => boolean | Promise<boolean>

/** click 事件载荷。 */
export interface SwipeActionClickEvent {
  /** 点击位置：left / right / inside。 */
  value: SwipeActionPosition
}

/** 组件暴露的方法。 */
export interface SwipeActionExpose {
  /** 关闭已展开的操作区；不传 reason 时不经过 beforeClose。 */
  close: (reason?: SwipeActionReason, position?: SwipeActionPosition) => void
}

/** 组件事件。 */
export interface SwipeActionEmits {
  /** 已展开时点击内容区或操作区，且关闭成功后触发。 */
  (e: 'click', payload: SwipeActionClickEvent): void
  /** 滑动状态变化时触发。 */
  (e: 'update:modelValue', value: SwipeActionStatus): void
}

export const swipeActionProps = {
  ...baseProps,

  /**
   * 当前滑动状态。
   * 可选值: 'left' | 'close' | 'right'
   * 默认值: 'close'
   */
  modelValue: {
    type: String as PropType<SwipeActionStatus>,
    default: 'close'
  },

  /**
   * 是否禁用滑动和点击关闭。
   * 默认值: false
   */
  disabled: {
    type: Boolean,
    default: false
  },

  /**
   * 关闭前拦截，接收 (reason, position)。
   * 默认值: 无
   */
  beforeClose: Function as PropType<SwipeActionBeforeClose>
}

export type SwipeActionProps = ExtractPropTypes<typeof swipeActionProps>
