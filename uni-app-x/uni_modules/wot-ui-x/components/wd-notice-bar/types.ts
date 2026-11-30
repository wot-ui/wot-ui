import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 公告栏类型；空字符串不套用类型色板。 */
export type NoticeBarType = 'warning' | 'info' | 'danger' | ''
/** 滚动方向。 */
export type NoticeBarScrollDirection = 'horizontal' | 'vertical'

/** 点击正文时上报当前可见项的索引与文案。 */
export interface NoticeBarClickPayload {
  /** 当前项索引；字符串文本固定为 0。 */
  index: number
  /** 当前项文案；空数组时为 undefined。 */
  text: string | undefined
}

export const noticeBarProps = {
  ...baseProps,
  /**
   * 通知栏文案；数组在横向轮播、竖向逐条滚动。
   * 类型: string | string[]
   * 默认值: ''
   */
  text: {
    type: [String, Array] as PropType<string | string[]>,
    default: ''
  },
  /**
   * 通知栏类型。
   * 可选值: 'warning' | 'info' | 'danger' | ''
   * 默认值: 'warning'
   */
  type: { type: String as PropType<NoticeBarType>, default: 'warning' },
  /**
   * 是否可滚动；竖向仅多条目时滚动。
   * 默认值: true
   */
  scrollable: { type: Boolean, default: true },
  /**
   * 每段滚动前的延迟时间（秒）；非法或负数按 0 处理。
   * 默认值: 1
   */
  delay: { type: Number, default: 1 },
  /**
   * 滚动速度（px/s）；小于等于 0 或非有限值时静止显示。
   * 默认值: 50
   */
  speed: { type: Number, default: 50 },
  /**
   * 是否可关闭。
   * 默认值: false
   */
  closable: { type: Boolean, default: false },
  /**
   * 是否换行显示；仅在横向且 scrollable=false 时生效。
   * 默认值: false
   */
  wrapable: { type: Boolean, default: false },
  /**
   * 左侧图标名称；与 prefix 插槽同时存在时 prop 优先。
   * 默认值: ''（旧实现运行时无默认值，判空行为一致）
   */
  prefix: { type: String, default: '' },
  /**
   * 文字与图标颜色，覆盖类型推导出的颜色。
   * 默认值: ''
   */
  color: { type: String, default: '' },
  /**
   * 背景颜色，覆盖类型推导出的背景。
   * 默认值: ''
   */
  backgroundColor: { type: String, default: '' },
  /**
   * 滚动方向；非法值按横向处理。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 'horizontal'
   */
  direction: { type: String as PropType<NoticeBarScrollDirection>, default: 'horizontal' }
}

export type NoticeBarProps = ExtractPropTypes<typeof noticeBarProps>

export type NoticeBarExpose = {
  /** 停止并重播动画；只重置动画，不重新显示已关闭的节点。 */
  reset: () => void
}

export type NoticeBarInstance = ComponentPublicInstance<NoticeBarProps, NoticeBarExpose>
