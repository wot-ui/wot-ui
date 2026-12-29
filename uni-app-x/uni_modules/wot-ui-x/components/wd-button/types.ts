import type { ExtractPropTypes, PropType } from 'vue'
import type { LoadingProps } from '../wd-loading/types'
import { baseProps } from '../../common/props'

/** 按钮类型。 */
export type ButtonType = 'primary' | 'success' | 'info' | 'warning' | 'danger'
/** 按钮视觉变体。 */
export type ButtonVariant = 'base' | 'plain' | 'dashed' | 'soft' | 'subtle' | 'text'
/** 按钮尺寸。 */
export type ButtonSize = 'mini' | 'small' | 'medium' | 'large'
/** 按钮图标位置。 */
export type ButtonIconPlacement = 'start' | 'end'

/** 首轮接入微信开放能力；App 仅支持 agreePrivacyAuthorization，Web 不支持。 */
export type ButtonOpenType =
  | 'feedback'
  | 'share'
  | 'getUserInfo'
  | 'contact'
  | 'getPhoneNumber'
  | 'getRealtimePhoneNumber'
  | 'launchApp'
  | 'openSetting'
  | 'chooseAvatar'
  | 'agreePrivacyAuthorization'
/** 原生 form 动作；不自动调用 wd-form 校验。 */
export type ButtonFormType = 'submit' | 'reset'
/** 微信用户信息语言。 */
export type ButtonLang = 'zh_CN' | 'zh_TW' | 'en'

export const buttonProps = {
  ...baseProps,
  /** 原生开放能力，具体可用值由目标平台决定。 */
  openType: String as PropType<ButtonOpenType>,
  /** 原生 form 提交或重置动作。 */
  formType: String as PropType<ButtonFormType>,
  /** 微信用户信息语言，默认由平台决定。 */
  lang: String as PropType<ButtonLang>,
  /** 微信客服会话来源。 */
  sessionFrom: String,
  /** 微信客服消息卡片标题。 */
  sendMessageTitle: String,
  /** 微信客服消息卡片路径。 */
  sendMessagePath: String,
  /** 微信客服消息卡片图片。 */
  sendMessageImg: String,
  /** 是否显示微信客服会话消息卡片，默认 false。 */
  showMessageCard: { type: Boolean, default: false },
  /** 微信打开 App 时传递的参数。 */
  appParameter: String,
  /** 是否阻止按钮祖先出现点击态，默认 false；不阻止事件冒泡。 */
  hoverStopPropagation: { type: Boolean, default: false },
  /**
   * 按钮类型。
   * 可选值: 'primary' | 'success' | 'info' | 'warning' | 'danger'
   * 默认值: 继承 Provider，根级为 'primary'
   */
  type: String as PropType<ButtonType>,
  /**
   * 按钮变体。
   * 可选值: 'base' | 'plain' | 'dashed' | 'soft' | 'subtle' | 'text'
   * 默认值: 继承 Provider，根级为 'base'
   */
  variant: String as PropType<ButtonVariant>,
  /**
   * 按钮尺寸。
   * 可选值: 'mini' | 'small' | 'medium' | 'large'
   * 默认值: 继承 Provider，根级为 'medium'
   */
  size: String as PropType<ButtonSize>,
  /**
   * 是否使用全圆角。
   * 默认值: 继承 Provider，根级为 false
   */
  round: { type: Boolean, default: undefined },
  /**
   * 是否禁用。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 是否加载中，同时阻止点击事件。
   * 默认值: false
   */
  loading: { type: Boolean, default: false },
  /**
   * 加载图标颜色。
   * 默认值: 使用按钮文字色
   */
  loadingColor: String,
  /**
   * 自定义加载指示器，支持当前 Loading 的配置项。
   * 未设置 size/color 时使用按钮加载尺寸与 loadingColor/文字色；未传对象时保留原生指示器。
   */
  loadingProps: Object as PropType<Partial<LoadingProps>>,
  /**
   * 是否撑满父容器。
   * 默认值: false
   */
  block: { type: Boolean, default: false },
  /**
   * 是否使用 0.5px 细边框。
   * 默认值: false
   */
  hairline: { type: Boolean, default: false },
  /**
   * 图标名称或图片路径。
   * 默认值: ''
   */
  icon: { type: String, default: '' },
  /**
   * 按钮图标位置。
   * 可选值: 'start' | 'end'
   * 默认值: 'start'
   */
  iconPlacement: { type: String as PropType<ButtonIconPlacement>, default: 'start' },
  /**
   * 默认按钮文字；默认插槽优先。
   * 默认值: ''
   */
  text: { type: String, default: '' },
  /**
   * 按钮节点标识。
   * 默认值: ''
   */
  buttonId: { type: String, default: '' },
  /**
   * 点击态出现延迟，单位 ms。
   * 默认值: 20
   */
  hoverStartTime: { type: Number, default: 20 },
  /**
   * 点击态保留时间，单位 ms。
   * 默认值: 70
   */
  hoverStayTime: { type: Number, default: 70 }
}
export type ButtonProps = ExtractPropTypes<typeof buttonProps>
