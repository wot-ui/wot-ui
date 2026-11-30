import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { ButtonProps } from '../wd-button/types'
import type { IconProps } from '../wd-icon/types'
import type { InputProps, InputType } from '../wd-input/types'
import type { TextareaProps } from '../wd-textarea/types'

/** 旧版三种函数式入口类型。 */
export type DialogType = 'alert' | 'confirm' | 'prompt'
/** 弹窗按钮风格。 */
export type DialogTheme = 'button' | 'text'
/** 操作按钮排列方式。 */
export type DialogActionLayout = 'horizontal' | 'vertical'
/**
 * 旧版声明的选择器联合类型。
 * useDialog 运行时只接受 string，对象形式仅为类型兼容保留，未实现 rootPortal 对象选择器。
 */
export type DialogSelector = string | { selector: string; rootPortal?: boolean }

/** 内置状态图标类型。 */
export type DialogBuiltinIconType = 'success' | 'info' | 'warning' | 'danger'

/** 内置图标名映射，与旧版一致。 */
export const DIALOG_BUILTIN_ICON_MAP: Record<DialogBuiltinIconType, string> = {
  success: 'check-circle-fill',
  info: 'info-circle-fill',
  warning: 'exclamation-circle-fill',
  danger: 'close-circle-fill'
}

/** OpenType 事件回调接口。 */
export interface DialogButtonOpenTypeEvents {
  /** 获取用户信息回调 (open-type="getUserInfo") */
  onGetuserinfo?: (detail: any) => void
  /** 客服消息回调 (open-type="contact") */
  onContact?: (detail: any) => void
  /** 获取手机号回调 (open-type="getPhoneNumber") */
  onGetphonenumber?: (detail: any) => void
  /** 获取实时手机号回调 (open-type="getRealtimePhoneNumber") */
  onGetrealtimephonenumber?: (detail: any) => void
  /** 错误回调 */
  onError?: (detail: any) => void
  /** 打开 APP 成功回调 (open-type="launchApp") */
  onLaunchapp?: (detail: any) => void
  /** 打开设置页回调 (open-type="openSetting") */
  onOpensetting?: (detail: any) => void
  /** 选择头像回调 (open-type="chooseAvatar") */
  onChooseavatar?: (detail: any) => void
  /** 同意隐私协议回调 (open-type="agreePrivacyAuthorization") */
  onAgreeprivacyauthorization?: (detail: any) => void
}

/** 需要从按钮透传属性中剥离的开放能力回调键。 */
export const OPEN_TYPE_EVENT_KEYS: (keyof DialogButtonOpenTypeEvents)[] = [
  'onGetuserinfo',
  'onContact',
  'onGetphonenumber',
  'onGetrealtimephonenumber',
  'onError',
  'onLaunchapp',
  'onOpensetting',
  'onChooseavatar',
  'onAgreeprivacyauthorization'
]

/** 自定义操作按钮。 */
export type DialogAction = Partial<ButtonProps> &
  DialogButtonOpenTypeEvents & {
    text?: string
    click?: () => void | Promise<void>
  }

/** 统一按钮配置：string 仅设置文本，object 透传按钮属性，null 隐藏。 */
export type DialogBoxButtonOption =
  | string
  | (Partial<ButtonProps> &
      DialogButtonOpenTypeEvents & {
        /** 按钮文本 */
        text?: string
      })
  | null

/** 旧版输入类型联合，保留声明。 */
export type DialogInputType = InputType | 'textarea'

export type DialogOptions = {
  /** 是否显示弹窗。旧组件由函数式通道控制，声明存在。 */
  show?: boolean
  /** 标题 */
  title?: string
  /** 消息内容 */
  msg?: string
  /** 弹窗类型。默认 alert */
  type?: DialogType
  /** 弹窗风格。默认 button */
  theme?: DialogTheme
  /** 弹窗层级。默认 99 */
  zIndex?: number
  /** 弹层内容懒渲染。默认 true */
  lazyRender?: boolean
  /** 顶部通栏图片地址 */
  headerImage?: string
  /** 状态图标，支持内置类型或任意图标名 */
  icon?: string
  /** 自定义图标颜色 */
  iconColor?: string
  /** 透传 Icon 组件属性 */
  iconProps?: Partial<IconProps>
  /** prompt 输入初值，优先级最高 */
  inputValue?: string | number
  /** prompt 内嵌 input 属性 */
  inputProps?: Partial<InputProps>
  /** prompt 内嵌 textarea 属性，存在即选择 textarea */
  textareaProps?: Partial<TextareaProps>
  /** prompt 输入正则校验 */
  inputPattern?: RegExp
  /** prompt 输入函数校验；旧逻辑按返回值 truthy 通过 */
  inputValidate?: (inputValue: string | number) => boolean | string
  /** 校验失败提示文案 */
  inputError?: string
  /** 是否显示错误信息 */
  showErr?: boolean
  /** 按钮排列方式。默认 horizontal */
  actionLayout?: DialogActionLayout
  /** 是否显示取消按钮，仅快捷方法归一化时消费 */
  showCancelButton?: boolean
  /** 确定按钮快捷文案 */
  confirmButtonText?: string
  /** 取消按钮快捷文案 */
  cancelButtonText?: string
  /** 确认按钮配置 */
  confirmButtonProps?: DialogBoxButtonOption
  /** 取消按钮配置 */
  cancelButtonProps?: DialogBoxButtonOption
  /** 自定义操作按钮列表，非空时优先于默认按钮 */
  actions?: DialogAction[]
  /** 是否支持点击蒙层关闭，回调 action 为 modal */
  closeOnClickModal?: boolean
  /** 是否展示关闭按钮 */
  showClose?: boolean
  /** 确认前钩子，返回 false 可阻止确认，支持 Promise */
  beforeConfirm?: DialogBeforeConfirm
}

export type DialogBeforeConfirm = (value: string | number) => boolean | Promise<boolean>

export type DialogOptionsWithCallBack = DialogOptions & {
  show?: boolean
  success?: (res: DialogResult) => void
  fail?: (res: DialogResult) => void
}

/** 结算动作，不新增枚举。 */
export type ActionType = 'confirm' | 'cancel' | 'modal' | 'close'

export type InputValidate = (inputValue: string | number) => boolean

export interface DialogResult {
  action: ActionType
  value?: string | number
}

export interface Dialog {
  show(options: DialogOptions | string): Promise<DialogResult>
  alert(options: DialogOptions | string): Promise<DialogResult>
  confirm(options: DialogOptions | string): Promise<DialogResult>
  prompt(options: DialogOptions | string): Promise<DialogResult>
  close(): void
}

/**
 * 组件声明属性。
 * 与旧版一致：多数视觉属性只声明、不进入函数式 reset；真正消费的是 selector/rootPortal
 * 以及函数式通道写入的状态。逐项有效范围见 handoff。
 */
export const dialogProps = {
  ...baseProps,
  /** 指定唯一标识，用于同一提供者内区分多个通道。默认 '' */
  selector: { type: String, default: '' },
  /** 是否外移到当前页面宿主，失败不伪装成功。默认 false */
  rootPortal: { type: Boolean, default: false },
  /** 标题。旧组件未从 props 消费，声明存在。默认 '' */
  title: { type: String, default: '' },
  /** 消息内容。旧组件未从 props 消费，声明存在。默认 '' */
  msg: { type: String, default: '' },
  /** 弹窗类型。旧组件未从 props 消费，声明存在。默认 alert */
  type: { type: String as PropType<DialogType>, default: 'alert' },
  /** 弹窗风格。旧组件未从 props 消费，声明存在。默认 button */
  theme: { type: String as PropType<DialogTheme>, default: 'button' },
  /** 弹窗层级。旧组件未从 props 消费，声明存在。默认 99 */
  zIndex: { type: Number, default: 99 },
  /** 内容懒渲染。旧组件未从 props 消费，声明存在。默认 true */
  lazyRender: { type: Boolean, default: true },
  /** 顶部图片。旧组件未从 props 消费，声明存在。 */
  headerImage: String,
  /** 状态图标。旧组件未从 props 消费，声明存在。 */
  icon: String,
  /** 图标颜色。旧组件未从 props 消费，声明存在。 */
  iconColor: String,
  /** 图标属性。旧组件未从 props 消费，声明存在。 */
  iconProps: Object as PropType<Partial<IconProps>>,
  /** prompt 输入属性。旧组件未从 props 消费，声明存在。 */
  inputProps: Object as PropType<Partial<InputProps>>,
  /** prompt 文本域属性。旧组件未从 props 消费，声明存在。 */
  textareaProps: Object as PropType<Partial<TextareaProps>>,
  /** prompt 正则校验。旧组件未从 props 消费，声明存在。 */
  inputPattern: RegExp,
  /** prompt 函数校验。旧组件未从 props 消费，声明存在。 */
  inputValidate: Function as PropType<DialogOptions['inputValidate']>,
  /** 校验错误文案。旧组件未从 props 消费，声明存在。 */
  inputError: String,
  /** 是否显示错误。旧组件未从 props 消费，声明存在。 */
  showErr: Boolean,
  /** 按钮排列方式。旧组件未从 props 消费，声明存在。默认 horizontal */
  actionLayout: { type: String as PropType<DialogActionLayout>, default: 'horizontal' },
  /** 确认按钮配置。旧组件未从 props 消费，声明存在。 */
  confirmButtonProps: { type: [String, Object] as PropType<DialogBoxButtonOption> },
  /** 取消按钮配置。旧组件未从 props 消费，声明存在。 */
  cancelButtonProps: { type: [String, Object] as PropType<DialogBoxButtonOption> },
  /** 是否显示取消按钮。旧组件未从 props 消费，声明存在。 */
  showCancelButton: Boolean,
  /** 确认按钮快捷文案。旧组件未从 props 消费，声明存在。 */
  confirmButtonText: String,
  /** 取消按钮快捷文案。旧组件未从 props 消费，声明存在。 */
  cancelButtonText: String,
  /** 自定义操作按钮。旧组件未从 props 消费，声明存在。 */
  actions: Array as PropType<DialogAction[]>,
  /** 遮罩关闭。旧组件未从 props 消费，声明存在。默认 false */
  closeOnClickModal: { type: Boolean, default: false },
  /** 关闭按钮。旧组件未从 props 消费，声明存在。 */
  showClose: Boolean,
  /** 确认前钩子。旧组件未从 props 消费，声明存在。 */
  beforeConfirm: Function as PropType<DialogBeforeConfirm>
}

export type DialogProps = ExtractPropTypes<typeof dialogProps>
