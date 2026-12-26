import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 主题类型。 */
export type TextType = 'default' | 'primary' | 'success' | 'warning' | 'error'

/** 文本处理模式。 */
export type TextMode = 'text' | 'date' | 'phone' | 'name' | 'price'

/** 文本装饰类型。 */
export type TextDecoration = 'none' | 'underline' | 'line-through' | 'overline'

/** 文本水平对齐方式。 */
export type TextAlign = 'left' | 'center' | 'right'

export const textProps = {
  ...baseProps,
  /**
   * 主题类型，决定默认文字颜色。
   * 可选值: 'default' | 'primary' | 'success' | 'warning' | 'error'
   * 默认值: 'default'
   */
  type: { type: String as PropType<TextType>, default: 'default' },
  /**
   * 文字内容。数字 0 会正常显示。
   * 类型: string | number
   * 默认值: ''
   */
  text: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 字体大小，须为具体 CSS 值。留空时继承主题 textFontSize。
   * 类型: string
   * 默认值: ''
   */
  size: { type: String, default: '' },
  /**
   * 水平对齐方式，未设置时保留原有对齐方式。
   * 可选值: 'left' | 'center' | 'right'
   */
  align: String as PropType<TextAlign>,
  /**
   * 文本处理模式。
   * 可选值: 'text' | 'date' | 'phone' | 'name' | 'price'
   * 默认值: 'text'
   */
  mode: { type: String as PropType<TextMode>, default: 'text' },
  /**
   * 文字装饰。
   * 可选值: 'none' | 'underline' | 'line-through' | 'overline'
   * 默认值: 'none'
   */
  decoration: { type: String as PropType<TextDecoration>, default: 'none' },
  /**
   * mode 为 phone 时，点击文本是否拨打 text 中的号码。
   * 默认值: false
   */
  call: { type: Boolean, default: false },
  /**
   * 是否粗体。
   * 默认值: false
   */
  bold: { type: Boolean, default: false },
  /**
   * 是否脱敏，mode 为 phone / name 时生效；其他 mode 开启会抛错（沿用旧逻辑）。
   * 默认值: false
   */
  format: { type: Boolean, default: false },
  /**
   * 文本颜色，须为具体颜色值。
   * 默认值: 继承主题类型颜色
   */
  color: { type: String, default: '' },
  /**
   * 前缀内容，也可使用 prefix 插槽。
   * 类型: string
   */
  prefix: String,
  /**
   * 后缀内容，也可使用 suffix 插槽。
   * 类型: string
   */
  suffix: String,
  /**
   * 文本显示行数，超出显示省略号，1–5 生效。
   * 类型: number
   */
  lines: Number,
  /**
   * 文本行高，须为具体 CSS 值。
   * 类型: string
   * 默认值: ''
   */
  lineHeight: { type: String, default: '' }
}

export type TextProps = ExtractPropTypes<typeof textProps>
