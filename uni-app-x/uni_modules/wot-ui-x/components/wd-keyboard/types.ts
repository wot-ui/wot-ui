import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 键盘模式。 */
export type KeyboardMode = 'default' | 'custom' | 'car'

/** 内部按键类型。 */
export type KeyboardKeyType = '' | 'delete' | 'extra' | 'close'

/** 车牌键盘语言。 */
export type CarKeyboardLang = 'zh' | 'en'

/** 渲染用按键；`id` 为稳定身份，不依赖可能重复的 text 做列表 key。 */
export interface KeyboardKey {
  id: string
  text?: number | string
  type?: KeyboardKeyType
  wider?: boolean
}

export const keyboardProps = {
  ...baseProps,
  /**
   * 是否可见；关闭请求只发 `update:visible`。
   * 默认值: false
   */
  visible: { type: Boolean, default: false },
  /**
   * 绑定的值。
   * 默认值: ''
   */
  modelValue: { type: String, default: '' },
  /**
   * 标题。
   * 类型: string
   */
  title: String,
  /**
   * 键盘模式。
   * 可选值: 'default' | 'custom' | 'car'
   * 默认值: 'default'
   */
  mode: { type: String as PropType<KeyboardMode>, default: 'default' },
  /**
   * 弹层层级。
   * 默认值: 100
   */
  zIndex: { type: Number, default: 100 },
  /**
   * 最大长度；沿用旧版“追加前比较长度”语义。
   * 默认值: Infinity
   */
  maxlength: { type: Number, default: Infinity },
  /**
   * 是否显示删除键（default 模式）。
   * 默认值: true
   */
  showDeleteKey: { type: Boolean, default: true },
  /**
   * 是否随机打乱 1-9 的顺序；0 与删除键固定。
   * 默认值: false
   */
  randomKeyOrder: { type: Boolean, default: false },
  /**
   * 关闭按钮文本。
   * 类型: string
   */
  closeText: String,
  /**
   * 取消按钮文本；为空时不显示。
   * 类型: string
   * 默认值: ''
   */
  cancelText: { type: String, default: '' },
  /**
   * 删除按钮文本；为空时显示删除图标。
   * 类型: string
   */
  deleteText: String,
  /**
   * 关闭按钮是否显示加载状态；仅展示，不隐含禁用。
   * 默认值: false
   */
  closeButtonLoading: { type: Boolean, default: false },
  /**
   * 是否显示深色遮罩；false 时遮罩透明但仍可拦截点击（受 hideOnClickOutside 控制）。
   * 默认值: false
   */
  modal: { type: Boolean, default: false },
  /**
   * 是否在点击外部时收起键盘；同时决定是否渲染遮罩。
   * 默认值: true
   */
  hideOnClickOutside: { type: Boolean, default: true },
  /**
   * 是否锁定页面滚动。
   * 默认值: true
   */
  lockScroll: { type: Boolean, default: true },
  /**
   * 是否在底部安全区留白；x Popup 无该能力，由本组件补一次 inset。
   * 默认值: true
   */
  safeAreaInsetBottom: { type: Boolean, default: true },
  /**
   * 额外按键，可传单个字符串或字符串数组；custom 模式支持两个。
   * 类型: string | string[]
   */
  extraKey: [String, Array] as PropType<string | Array<string>>,
  /**
   * 是否从页面中脱离出来（root-portal）。
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false },
  /**
   * 车牌键盘语言模式，仅 mode=car 生效。
   * 可选值: 'zh' | 'en'
   */
  carLang: String as PropType<CarKeyboardLang>,
  /**
   * 车牌键盘是否自动切换语言；沿用旧版仅写内部值的语义。
   * 默认值: false
   */
  autoSwitchLang: { type: Boolean, default: false }
}

export type KeyboardProps = ExtractPropTypes<typeof keyboardProps>
