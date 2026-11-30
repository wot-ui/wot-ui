import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

export const passwordInputProps = {
  ...baseProps,
  /**
   * 绑定的值；组件只展示，不修改该值。
   * 默认值: ''
   */
  modelValue: { type: String, default: '' },
  /**
   * 是否隐藏密码内容。
   * 默认值: true
   */
  mask: { type: Boolean, default: true },
  /**
   * 输入框下方文字提示。
   * 默认值: ''
   */
  info: { type: String, default: '' },
  /**
   * 输入框下方错误提示，优先于 info。
   * 默认值: ''
   */
  errorInfo: { type: String, default: '' },
  /**
   * 输入格之间的间距，数字按 px 处理。
   * 默认值: 0
   */
  gutter: { type: [Number, String] as PropType<number | string>, default: 0 },
  /**
   * 密码最大长度（格子数量）。
   * 默认值: 6
   */
  length: { type: Number, default: 6 },
  /**
   * 是否已聚焦；聚焦时在值长度位置显示光标，满位不显示。
   * 默认值: true
   */
  focused: { type: Boolean, default: true }
}

export type PasswordInputProps = ExtractPropTypes<typeof passwordInputProps>
