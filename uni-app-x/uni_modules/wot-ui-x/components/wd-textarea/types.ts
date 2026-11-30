import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 键盘右下角按钮文字。旧版 ConfirmType 的五个合法值与原生 textarea 的 return 默认值分开。 */
export type TextareaConfirmType = 'send' | 'search' | 'next' | 'go' | 'done'

/** 清空按钮展示时机；与旧版 InputClearTrigger 结构等价，组件内不依赖 wd-input 的类型。 */
export type TextareaClearTrigger = 'focus' | 'always'

/** 原生 inputmode 合法值；当前官方 textarea 属性表只在 Web 声明支持。 */
export type TextareaInputMode = 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url'

export const textareaProps = {
  ...baseProps,
  /**
   * 自定义文本域容器类名。旧版只声明未消费，本轮接到真实 body 容器。
   * 默认值: ''
   */
  customTextareaContainerClass: { type: String, default: '' },
  /**
   * 自定义文本域类名。
   * 默认值: ''
   */
  customTextareaClass: { type: String, default: '' },
  /**
   * 绑定值；字符串和数字都按字符串显示，0 正常显示。
   * 类型: string | number
   * 默认值: ''
   */
  modelValue: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 占位文本；未提供时回退旧版中文“请输入...”，显式空串保持空。
   * 类型: string
   */
  placeholder: String,
  /**
   * 原生属性，指定 placeholder 的样式。
   * 类型: string
   */
  placeholderStyle: String,
  /**
   * 原生属性，指定 placeholder 的样式类。
   * 默认值: ''
   */
  placeholderClass: { type: String, default: '' },
  /**
   * 原生属性，是否禁用。只读状态也通过原生 disabled 实现。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 原生属性，最大输入长度；0 和正数为合法值，负数不限制。初始化截断还要求 showWordLimit，且按 UTF-16 长度预算而不是码点。
   * 默认值: -1
   */
  maxlength: { type: Number, default: -1 },
  /**
   * 原生属性，自动聚焦并拉起键盘；只在首次生效。
   * 默认值: false
   */
  autoFocus: { type: Boolean, default: false },
  /**
   * 原生属性，获取焦点。
   * 默认值: false
   */
  focus: { type: Boolean, default: false },
  /**
   * 原生属性，是否自动增高；开启后 style.height 不生效。
   * 默认值: false
   */
  autoHeight: { type: Boolean, default: false },
  /**
   * 原生属性，textarea 位于 position:fixed 区域时显式声明。仅微信小程序声明支持。
   * 默认值: false
   */
  fixed: { type: Boolean, default: false },
  /**
   * 原生属性，指定光标与键盘的距离；当前官方矩阵 Web / HarmonyOS 未声明支持。
   * 默认值: 0
   */
  cursorSpacing: { type: Number, default: 0 },
  /**
   * 原生属性，focus 时的光标位置；0 是合法位置，本组件不再把 0 判成缺失。
   * 默认值: -1
   */
  cursor: { type: Number, default: -1 },
  /**
   * 原生属性，键盘右下角按钮文字。未提供时不强制 done，保留原生 return 默认值。
   * 类型: 'send' | 'search' | 'next' | 'go' | 'done'
   */
  confirmType: String as PropType<TextareaConfirmType>,
  /**
   * 原生属性，点击键盘右下角按钮时是否保持键盘不收起。
   * 默认值: false
   */
  confirmHold: { type: Boolean, default: false },
  /**
   * 原生属性，是否显示键盘上方完成按钮栏。仅微信小程序声明支持。
   * 默认值: true
   */
  showConfirmBar: { type: Boolean, default: true },
  /**
   * 原生属性，光标起始位置，自动聚焦时有效，需与 selectionEnd 搭配。
   * 默认值: -1
   */
  selectionStart: { type: Number, default: -1 },
  /**
   * 原生属性，光标结束位置，自动聚焦时有效，需与 selectionStart 搭配。
   * 默认值: -1
   */
  selectionEnd: { type: Number, default: -1 },
  /**
   * 原生属性，键盘弹起时是否自动上推页面；Web 未声明支持。
   * 默认值: true
   */
  adjustPosition: { type: Boolean, default: true },
  /**
   * 原生属性，是否去掉 iOS 下的默认内边距。仅微信小程序声明支持。
   * 默认值: false
   */
  disableDefaultPadding: { type: Boolean, default: false },
  /**
   * 原生属性，focus 状态下点击页面时是否不收起键盘；Web / HarmonyOS Vapor 未声明支持。
   * 默认值: false
   */
  holdKeyboard: { type: Boolean, default: false },
  /**
   * 原生属性，输入类型提示；当前官方属性表仅 Web 声明支持。
   * 类型: TextareaInputMode
   * 默认值: 'text'
   */
  inputmode: { type: String as PropType<TextareaInputMode>, default: 'text' },
  /**
   * 是否显示清空按钮。
   * 默认值: false
   */
  clearable: { type: Boolean, default: false },
  /**
   * 只读状态；通过原生 disabled 与同层遮罩实现，不承诺可选择/复制文本。
   * 默认值: false
   */
  readonly: { type: Boolean, default: false },
  /**
   * 前置图标，沿用 x Icon 的内置图标名或图片路径。旧版 iconPrefix/cssIcon 未迁移底层能力，本轮不提供。
   * 类型: string
   */
  prefixIcon: String,
  /**
   * 是否显示字数限制，需要同时设置 maxlength；字数按 Unicode 码点统计父级值。
   * 默认值: false
   */
  showWordLimit: { type: Boolean, default: false },
  /**
   * 错误状态，文本显示为错误色。
   * 默认值: false
   */
  error: { type: Boolean, default: false },
  /**
   * 显示清除图标的时机，always 表示输入框不为空时展示，focus 表示聚焦且不为空时展示。
   * 类型: 'focus' | 'always'
   * 默认值: 'always'
   */
  clearTrigger: { type: String as PropType<TextareaClearTrigger>, default: 'always' },
  /**
   * 是否在点击清除按钮时聚焦输入框。
   * 默认值: true
   */
  focusWhenClear: { type: Boolean, default: true },
  /**
   * 紧凑模式，移除内边距和背景色，在结合 cell 使用时建议开启。旧版未提供时依赖 FormItem 推导，本轮 Form 未迁移，未提供即 false。
   * 默认值: false
   */
  compact: { type: Boolean, default: undefined as boolean | undefined }
}

export type TextareaProps = ExtractPropTypes<typeof textareaProps>
