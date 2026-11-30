import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 搜索框变体，与旧 wd-search 的 SearchVariant 一致。 */
export type SearchVariant = 'filled' | 'plain' | 'light'

/**
 * 输入框类型。取值与旧 `InputType` / x `wd-input` 相同，但组件内本地声明，
 * 不运行时引用其它组件；各平台真正支持的类型见 handoff 的原生矩阵。
 */
export type SearchInputType = 'text' | 'number' | 'digit' | 'idcard' | 'safe-password' | 'nickname' | 'tel'

export const searchProps = {
  ...baseProps,
  /**
   * 自定义输入框类名。
   * 默认值: ''
   */
  customInputClass: { type: String, default: '' },
  /**
   * 输入框内容，双向绑定。
   * 类型: string
   * 默认值: ''
   */
  modelValue: { type: String, default: '' },
  /**
   * 搜索框占位文本；未提供或显式空串时回退“搜索”（旧版 truthy 回退）。
   * 类型: string
   */
  placeholder: String,
  /**
   * 输入框类型，与 wd-input 一致。
   * 类型: 'text' | 'number' | 'digit' | 'idcard' | 'safe-password' | 'nickname' | 'tel'
   * 默认值: 'text'
   */
  type: { type: String as PropType<SearchInputType>, default: 'text' },
  /**
   * 搜索框右侧文本；未提供或显式空串时回退“取消”（旧版 truthy 回退）。
   * 类型: string
   */
  cancelTxt: String,
  /**
   * 搜索框变体。
   * 类型: 'filled' | 'plain' | 'light'
   * 默认值: 'plain'
   */
  variant: { type: String as PropType<SearchVariant>, default: 'plain' },
  /**
   * 是否隐藏右侧文本；为 true 时 suffix 插槽同样隐藏（旧版事实）。
   * 默认值: false
   */
  hideCancel: { type: Boolean, default: false },
  /**
   * 是否禁用搜索框；禁用态不显示清空入口，也不清空、不新聚焦（本轮修正的旧边界）。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 原生属性，最大输入长度。-1 表示无限制；原样透传给原生 input，不额外做逻辑截断。
   * 默认值: -1
   */
  maxlength: { type: Number, default: -1 },
  /**
   * placeholder 居左；开启后输入框常显，不使用居中 cover。
   * 默认值: false
   */
  placeholderLeft: { type: Boolean, default: false },
  /**
   * 是否自动聚焦；旧版只有 true 触发聚焦，false 不主动失焦。
   * 默认值: false
   */
  focus: { type: Boolean, default: false },
  /**
   * 是否在点击清除按钮时聚焦输入框。
   * 默认值: false
   */
  focusWhenClear: { type: Boolean, default: false },
  /**
   * 原生属性，指定 placeholder 的样式；仅颜色/字号/字重会同时应用到居中 cover。
   * 类型: string
   */
  placeholderStyle: String,
  /**
   * 原生属性，指定 placeholder 的样式类。
   * 默认值: ''
   */
  placeholderClass: { type: String, default: '' }
}

export type SearchProps = ExtractPropTypes<typeof searchProps>
