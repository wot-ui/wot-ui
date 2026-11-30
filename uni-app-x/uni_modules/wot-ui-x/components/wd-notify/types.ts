import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { PortalError } from '../../composables/use-page-portal'

/** 通知类型；默认 danger。 */
export type NotifyType = 'primary' | 'success' | 'danger' | 'warning'
/** 弹出位置。 */
export type NotifyPosition = 'top' | 'bottom'
/** 展示形态；floating 使用独立边距、圆角和阴影。 */
export type NotifyVariant = 'filled' | 'floating'
/** 点击回调收到的原始事件；不使用 DOM MouseEvent 类型，保证 App 原生编译。 */
export type NotifyClickEvent = unknown

/**
 * 运行时合并后的完整状态。组件注入通道和受控模式都收敛到这个结构，
 * 避免模板在多个来源之间判断空值。
 */
export interface NotifyState {
  type: NotifyType
  color: string
  zIndex: number
  visible: boolean
  message: string | number
  duration: number
  position: NotifyPosition
  safeHeight: number | undefined
  background: string
  rootPortal: boolean
  closable: boolean
  variant: NotifyVariant
  onClick?: (event: NotifyClickEvent) => void
  onOpened?: () => void
  onClosed?: () => void
}

/** showNotify 接受的配置；selector 由 useNotify 参数决定，不属于单次配置。 */
export type NotifyOptions = Partial<NotifyState>

/** 与实际生成的 notify-* 令牌一致；旧 *Background 名称不再声明为有效覆盖。 */
export type NotifyThemeVars = Pick<
  import('../../styles/theme').ConfigProviderThemeVars,
  | 'notifyPadding'
  | 'notifyFontSize'
  | 'notifyTextColor'
  | 'notifyLineHeight'
  | 'notifyPrimaryBg'
  | 'notifyPrimaryColor'
  | 'notifySuccessBg'
  | 'notifySuccessColor'
  | 'notifyDangerBg'
  | 'notifyDangerColor'
  | 'notifyWarningBg'
  | 'notifyWarningColor'
  | 'notifyIconSize'
  | 'notifyIconSpacing'
  | 'notifyFloatingBg'
  | 'notifyFloatingColor'
  | 'notifyFloatingRadius'
  | 'notifyFloatingMarginHorizontal'
  | 'notifyFloatingMarginVertical'
  | 'notifyFloatingShadow'
>

export const notifyProps = {
  ...baseProps,
  /**
   * 类型。
   * 可选值: 'primary' | 'success' | 'danger' | 'warning'
   * 默认值: 'danger'
   */
  type: { type: String as PropType<NotifyType>, default: 'danger' },
  /**
   * 字体颜色，覆盖类型推导出的颜色。
   * 默认值: ''
   */
  color: { type: String, default: '' },
  /**
   * 固定层级；与同层 Popup 使用同一套直接兄弟比较。
   * 默认值: 99
   */
  zIndex: { type: Number, default: 99 },
  /**
   * 受控显示状态；注入通道存在时以通道为准。
   * 默认值: false
   */
  visible: { type: Boolean, default: false },
  /**
   * 展示文案，支持数字 0；旧版单行省略，不把换行渲染为多行。
   * 默认值: ''
   */
  message: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 指定唯一标识；空字符串为页面默认通道。
   * 默认值: ''
   */
  selector: { type: String, default: '' },
  /**
   * 展示时长(ms)，小于等于 0 时常驻；受控组件本身不自动计时。
   * 默认值: 3000
   */
  duration: { type: Number, default: 3000 },
  /**
   * 弹出位置。
   * 可选值: 'top' | 'bottom'
   * 默认值: 'top'
   */
  position: { type: String as PropType<NotifyPosition>, default: 'top' },
  /**
   * 顶部安全高度，与页面内容区偏移相加；bottom 位置不参与。
   * 默认值: undefined
   */
  safeHeight: { type: Number as PropType<number | undefined>, default: undefined },
  /**
   * 背景颜色，覆盖类型/形态推导出的背景。
   * 默认值: ''
   */
  background: { type: String, default: '' },
  /**
   * 是否外移到当前页面宿主；宿主缺失时通过 error 事件诊断。
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false },
  /**
   * 是否显示关闭按钮；false 时不渲染 close 插槽。
   * 默认值: false
   */
  closable: { type: Boolean, default: false },
  /**
   * 展示形态。
   * 可选值: 'filled' | 'floating'
   * 默认值: 'filled'
   */
  variant: { type: String as PropType<NotifyVariant>, default: 'filled' }
}

export type NotifyProps = ExtractPropTypes<typeof notifyProps>

/**
 * x 新增的 portal 诊断事件负载；旧组件没有 error 事件，
 * 这里只转发 Popup/RootPortal 的公开失败信息，不把失败伪装成成功。
 */
export type NotifyPortalError = PortalError
