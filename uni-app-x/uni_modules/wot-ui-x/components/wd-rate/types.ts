import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 评分组件属性定义。
 * 保留旧版全部已实现属性；iconPrefix / cssIcon 依赖 Icon 的自定义类名能力，
 * x 的 Icon 尚未迁移，本轮不声明无作用的兼容属性。
 */
export const rateProps = {
  ...baseProps,

  /**
   * 评分最大值。
   * 默认值: 5
   */
  num: { type: Number, default: 5 },

  /**
   * 当前分数，使用 v-model 双向绑定。
   * 类型: string | number | null
   * 默认值: null
   */
  modelValue: { type: [String, Number] as PropType<string | number | null>, default: null },

  /**
   * 是否只读。只读时阻止点击与滑动，不改变透明度。
   * 默认值: false
   */
  readonly: { type: Boolean, default: false },

  /**
   * 图标大小，数字字符串按 px 处理。
   * 默认值: 24px（旧 rate-size，x 暂未生成组件令牌）
   */
  size: { type: String },

  /**
   * 图标间距，数字按 px 处理。
   * 默认值: 6px（旧 rate-item-space）
   */
  space: { type: [Number, String] as PropType<number | string> },

  /**
   * 未选中图标颜色，渐变值按首个有效颜色纯色降级。
   * 默认值: #C9CBD4FF（旧 rate-color 解析值）
   */
  color: { type: String },

  /**
   * 选中图标颜色，支持线性渐变字符串或双色数组（按总分 60% 阈值分段，不逐星配色）。
   * 默认值: #FAAD14FF（旧 rate-active-color 解析值）
   */
  activeColor: { type: [String, Array] as PropType<string | string[]> },

  /**
   * 未选中图标名称。iconPrefix / cssIcon 能力未迁移，仅支持 Icon 现有内置名或图片路径。
   * 默认值: 'star-fill'
   */
  icon: { type: String, default: 'star-fill' },

  /**
   * 选中图标名称。同上，不支持自定义类名前缀。
   * 默认值: 'star-fill'
   */
  activeIcon: { type: String, default: 'star-fill' },

  /**
   * 是否禁用。只处理组件自身禁用，不继承未迁移的 Form 禁用。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },

  /**
   * 是否允许半选，点击或滑动左半区得到 0.5 分。
   * 默认值: false
   */
  allowHalf: { type: Boolean, default: false },

  /**
   * 是否允许清空：仅再次点击最小值（整星 1、半星 0.5）时归零，拖动不清空。
   * 默认值: false
   */
  clearable: { type: Boolean, default: false },

  /**
   * 是否为块级元素。
   * 默认值: false
   */
  block: { type: Boolean, default: false }
}

/** 评分组件 Props 类型 */
export type RateProps = ExtractPropTypes<typeof rateProps>

/** change 事件载荷，与旧版 { value } 保持一致 */
export type RateChangePayload = { value: number }
