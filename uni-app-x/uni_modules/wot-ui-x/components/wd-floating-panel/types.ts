import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 拖动结束的吸附结果；与旧版 `height-change` 载荷一致。 */
export interface FloatingPanelHeightChange {
  height: number
}

/** 触摸来自头部还是内容区；决定所有权初始值。 */
export type FloatingPanelTouchZone = 'header' | 'content'

/**
 * 一次手势的所有权：
 * - `header`：头部拖动，始终更新面板；
 * - `content-panel`：内容区拖动面板（未到最大锚点，或顶部继续下拉）；
 * - `content-scroll`：内容区滚动，面板高度不变；
 * - `pending`：最大锚点且 scrollTop 为 0，等待首个有效 move 判方向；
 * - `ignored`：横向滑动/多点/取消，不更新面板也不发事件。
 */
export type FloatingPanelGestureOwner = 'none' | 'header' | 'content-panel' | 'content-scroll' | 'pending' | 'ignored'

/**
 * 浮动面板属性定义，保留旧 wd-floating-panel 的全部公开 props。
 * 无 expose；内容使用默认插槽。
 */
export const floatingPanelProps = {
  ...baseProps,

  /**
   * 当前面板显示高度，单位 px；`v-model:height`。
   * 初始值会吸附到最近锚点；外部显式 0 会生效，不会被 truthy 判断忽略。
   * 默认值: 0
   */
  height: { type: Number, default: 0 },

  /**
   * 自定义锚点，单位 px；默认 `[100, round(windowHeight * 0.6)]`。
   * 本地规范化：过滤非有限/负数、去重、升序，不改写传入数组；单锚点固定在该高度。
   * 默认值: []
   */
  anchors: { type: Array as PropType<number[]>, default: () => [] },

  /**
   * 是否开启底部安全区适配；只在面板内补一次 padding-bottom。
   * 默认值: false
   */
  safeAreaInsetBottom: { type: Boolean, default: false },

  /**
   * 是否显示内容区滚动条。
   * 默认值: true
   */
  showScrollbar: { type: Boolean, default: true },

  /**
   * 动画时长，单位 ms；`0` 禁用动画，字符串支持数字/`300ms`/`0.3s`。
   * 默认值: 300
   */
  duration: { type: [Number, String] as PropType<number | string>, default: 300 },

  /**
   * 是否允许内容区拖动面板：false 时内容只滚动，头部仍可拖动。
   * 默认值: true
   */
  contentDraggable: { type: Boolean, default: true }
}

export type FloatingPanelProps = ExtractPropTypes<typeof floatingPanelProps>
