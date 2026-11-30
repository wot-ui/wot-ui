import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 标签类型。 */
export type TagType = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'volcano' | 'lightblue' | 'cyan' | 'pink' | 'purple'
/** 标签变体。 */
export type TagVariant = 'light' | 'dark' | 'plain' | 'dashed' | 'text'
/** 标签尺寸。 */
export type TagSize = 'small' | 'medium' | 'large' | 'extra-large' | 'default'

export const tagProps = {
  ...baseProps,
  /**
   * 标签尺寸。
   * 可选值: 'small' | 'medium' | 'large' | 'extra-large' | 'default'
   * 默认值: 继承 Provider，根级为 'default'
   */
  size: String as PropType<TagSize>,
  /**
   * 标签类型。
   * 可选值: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'volcano' | 'lightblue' | 'cyan' | 'pink' | 'purple'
   * 默认值: 'default'
   */
  type: { type: String as PropType<TagType>, default: 'default' },
  /**
   * 左侧图标名称；与 `icon` 插槽同时存在时插槽优先。
   * 默认值: ''
   */
  icon: { type: String, default: '' },
  /**
   * 是否可关闭。
   * 默认值: false
   */
  closable: { type: Boolean, default: false },
  /**
   * 是否为新增标签，点击后切换为原生输入框。
   * 默认值: false
   */
  dynamic: { type: Boolean, default: false },
  /**
   * 文字颜色，覆盖类型与变体推导出的颜色。
   * 默认值: ''
   */
  color: { type: String, default: '' },
  /**
   * 背景色与边框色；镂空、虚线、纯文本变体只影响边框色。
   * 默认值: ''
   */
  bgColor: { type: String, default: '' },
  /**
   * 是否使用全圆角。
   * 默认值: 继承 Provider，根级为 false
   */
  round: { type: Boolean, default: undefined },
  /**
   * 是否为标记类型（右上角直角）。
   * 默认值: false
   */
  mark: { type: Boolean, default: false },
  /**
   * 标签变体。
   * 可选值: 'light' | 'dark' | 'plain' | 'dashed' | 'text'
   * 默认值: 继承 Provider，根级为 'dark'
   */
  variant: String as PropType<TagVariant>
}
export type TagProps = ExtractPropTypes<typeof tagProps>
