import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

export type InputClearTrigger = 'focus' | 'always'

export type InputType = 'text' | 'number' | 'digit' | 'idcard' | 'safe-password' | 'nickname' | 'tel'

export type InputConfirmType = 'send' | 'search' | 'next' | 'go' | 'done'

export const inputProps = {
  ...baseProps,
  /**
   * 自定义输入框类名
   */
  customInputClass: { type: String, default: '' },
  // 原生属性
  /**
   * 占位文本
   */
  placeholder: String,
  /**
   * 原生属性，指定 placeholder 的样式，目前仅支持color,font-size和font-weight
   */
  placeholderStyle: String,
  /**
   * 原生属性，指定 placeholder 的样式类
   */
  placeholderClass: { type: String, default: '' },
  /**
   * 原生属性，指定光标与键盘的距离。取 input 距离底部的距离和cursor-spacing指定的距离的最小值作为光标与键盘的距离
   */
  cursorSpacing: { type: Number, default: 0 },
  /**
   * 原生属性，指定focus时的光标位置
   */
  cursor: { type: Number, default: -1 },
  /**
   * 原生属性，光标起始位置，自动聚集时有效，需与selection-end搭配使用
   */
  selectionStart: { type: Number, default: -1 },
  /**
   * 原生属性，光标结束位置，自动聚集时有效，需与selection-start搭配使用
   */
  selectionEnd: { type: Number, default: -1 },
  /**
   * 原生属性，键盘弹起时，是否自动上推页面
   */
  adjustPosition: { type: Boolean, default: true },
  /**
   * focus时，点击页面的时候不收起键盘
   */
  holdKeyboard: { type: Boolean, default: false },
  /**
   * 设置键盘右下角按钮的文字，仅在type='text'时生效，可选值：done / go / next / search / send
   */
  confirmType: { type: String as PropType<InputConfirmType>, default: 'done' },
  /**
   * 点击键盘右下角按钮时是否保持键盘不收起
   */
  confirmHold: { type: Boolean, default: false },
  /**
   * 原生属性，获取焦点
   */
  focus: { type: Boolean, default: false },
  /**
   * 类型，可选值：text / number / digit / idcard / safe-password / nickname / tel
   */
  type: { type: String as PropType<InputType>, default: 'text' },
  /**
   * 原生属性，最大长度；原样透传给原生 input。
   * 初始化按 UTF-16 长度预算截断，显示计数按 Unicode 码点；二者与平台原生编辑限制不保证一致。
   */
  maxlength: {
    type: Number,
    default: -1
  },
  /**
   * 原生属性，禁用
   */
  disabled: { type: Boolean, default: false },
  /**
   * 微信小程序原生属性，强制 input 处于同层状态，默认 focus 时 input 会切到非同层状态 (仅在 iOS 下生效)
   */
  alwaysEmbed: { type: Boolean, default: false },
  // 原生属性结束
  /**
   * 输入框的值靠右展示
   */
  alignRight: { type: Boolean, default: false },
  /**
   * 绑定值
   */
  modelValue: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 显示为密码框
   */
  showPassword: { type: Boolean, default: false },
  /**
   * 显示清空按钮
   */
  clearable: { type: Boolean, default: false },
  /**
   * 只读
   */
  readonly: { type: Boolean, default: false },
  /**
   * 前置图标，icon组件中的图标类名
   */
  prefixIcon: String,
  /**
   * 后置图标，icon组件中的图标类名
   */
  suffixIcon: String,
  /**
   * 显示字数限制，需要同时设置 maxlength
   */
  showWordLimit: { type: Boolean, default: false },
  /**
   * 设置输入框错误状态，错误状态时为红色
   */
  error: { type: Boolean, default: false },
  /**
   * 显示清除图标的时机，always 表示输入框不为空时展示，focus 表示输入框聚焦且不为空时展示
   * 类型: "focus" | "always"
   * 默认值: "always"
   */
  clearTrigger: { type: String as PropType<InputClearTrigger>, default: 'always' },
  /**
   * 是否在点击清除按钮时聚焦输入框
   * 类型: boolean
   * 默认值: true
   */
  focusWhenClear: { type: Boolean, default: true },
  /**
   * 是否忽略组件内对文本合成系统事件的处理。仅 Web 透传给原生 input；为 false 时合成期间也会收到 input，组件不另行合成输入事件
   * 类型: boolean
   * 默认值: true
   */
  ignoreCompositionEvent: { type: Boolean, default: true },
  /**
   * 紧凑模式，移除内边距和背景色，在结合 cell 或 form-item 使用时建议开启
   * 类型: boolean
   * 默认值: false；Form 自动紧凑模式待 Form 迁移
   */
  compact: { type: Boolean, default: undefined as boolean | undefined }
}

export type InputProps = ExtractPropTypes<typeof inputProps>
