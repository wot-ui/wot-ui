import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { LoadingType } from '../wd-loading/types'

/** 结果图标类型；'loading' 走加载指示器，其余映射到现有内置图标。 */
export type ToastIconType = 'success' | 'error' | 'warning' | 'loading' | 'info'
/** 提示位置，沿用旧组件四个档位。 */
export type ToastPositionType = 'top' | 'middle-top' | 'middle' | 'bottom'
/** 图标与文案的排列方向。 */
export type ToastDirection = 'vertical' | 'horizontal'
/** 加载形态，沿用旧 Loading 类型。 */
export type ToastLoadingType = LoadingType

/**
 * 一次展示的完整选项。
 * 服务状态只由函数式调用驱动；组件本身没有 show/duration 属性。
 */
export type ToastOptions = {
  /** 消息内容 */
  msg?: string
  /** 展示时长，单位 ms；小于等于 0 表示不自动关闭 */
  duration?: number
  /** 排列方向 */
  direction?: ToastDirection
  /** 结果图标 */
  iconName?: ToastIconType
  /** 图标大小，数字按 px 处理 */
  iconSize?: number | string
  /** 加载形态 */
  loadingType?: ToastLoadingType
  /** 加载颜色，须为具体颜色值 */
  loadingColor?: string
  /** 加载大小，数字按 px 处理 */
  loadingSize?: number | string
  /** 图标颜色，须为具体颜色值 */
  iconColor?: string
  /** 提示位置 */
  position?: ToastPositionType
  /** 内部展示开关；调用方通常无需传入 */
  show?: boolean
  /** 同层层级 */
  zIndex?: number
  /** 是否存在遮罩层，遮罩会阻止背景点击并接页面滚动锁 */
  cover?: boolean
  /** 内置图标名称，沿用旧用法（例如 star） */
  iconClass?: string
  /** 完全展示后的回调 */
  opened?: () => void
  /** 完全关闭后的回调 */
  closed?: () => void
}

export interface Toast {
  /** 打开提示；字符串按 msg 处理 */
  show(toastOptions: ToastOptions | string): void
  /** 成功提示，默认 1500ms */
  success(toastOptions: ToastOptions | string): void
  /** 错误提示，默认 2000ms */
  error(toastOptions: ToastOptions | string): void
  /** 常规提示，默认 2000ms */
  info(toastOptions: ToastOptions | string): void
  /** 警告提示，默认 2000ms */
  warning(toastOptions: ToastOptions | string): void
  /** 加载提示，默认无限且带遮罩 */
  loading(toastOptions: ToastOptions | string): void
  /** 关闭提示 */
  close(): void
}

export const toastProps = {
  ...baseProps,
  /**
   * 通道选择器；与 useToast(selector) 对应。
   * 默认值: ''
   */
  selector: { type: String, default: '' },
  /**
   * 提示信息。
   * 默认值: ''
   */
  msg: { type: String, default: '' },
  /**
   * 排列方向。
   * 可选值: 'vertical' | 'horizontal'
   * 默认值: 'horizontal'
   */
  direction: { type: String as PropType<ToastDirection>, default: 'horizontal' },
  /**
   * 结果图标；'loading' 使用加载指示器。
   * 可选值: 'success' | 'error' | 'warning' | 'loading' | 'info'
   * 默认值: ''
   */
  iconName: { type: String as PropType<ToastIconType | ''>, default: '' },
  /**
   * 图标大小，数字按 px 处理。
   * 默认值: 继承组件令牌 toast-icon-size（24px）
   */
  iconSize: [String, Number],
  /**
   * 加载类型。
   * 可选值: 'circular' | 'spinner' | 'dots'
   * 默认值: 'circular'
   */
  loadingType: { type: String as PropType<ToastLoadingType>, default: 'circular' },
  /**
   * 加载颜色，须为具体颜色值。
   * 默认值: '#ffffff'
   */
  loadingColor: { type: String, default: '#ffffff' },
  /**
   * 加载大小，数字按 px 处理。
   * 默认值: 继承 Loading 组件默认值
   */
  loadingSize: [String, Number],
  /**
   * 图标颜色，须为具体颜色值。
   * 默认值: 继承主题 textWhite
   */
  iconColor: String,
  /**
   * 提示位置。
   * 可选值: 'top' | 'middle-top' | 'middle' | 'bottom'
   * 默认值: 'middle'
   */
  position: { type: String as PropType<ToastPositionType>, default: 'middle' },
  /**
   * 同层层级。
   * 默认值: 100
   */
  zIndex: { type: Number, default: 100 },
  /**
   * 是否存在遮罩层。
   * 默认值: false
   */
  cover: { type: Boolean, default: false },
  /**
   * 内置图标名称，沿用旧用法（例如 star）。
   * 默认值: ''
   */
  iconClass: { type: String, default: '' },
  /**
   * 完全展示后的回调。
   * 默认值: undefined
   */
  opened: Function as PropType<() => void>,
  /**
   * 完全关闭后的回调。
   * 默认值: undefined
   */
  closed: Function as PropType<() => void>
}

export type ToastProps = ExtractPropTypes<typeof toastProps>
