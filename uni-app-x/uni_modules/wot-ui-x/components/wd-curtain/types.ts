import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 关闭按钮相对幕帘图片的位置。
 * inset 在图片内部；top / bottom / top-left / top-right / bottom-left / bottom-right 在图片边界之外。
 */
export type ClosePosition = 'inset' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export const curtainProps = {
  ...baseProps,
  /**
   * 绑定值，展示/关闭幕帘。
   * 旧版与 modelValue 同时传入时按 `modelValue || value` 决定初始状态，之后各自 watch 覆盖内部值。
   * @deprecated 请使用 modelValue
   * 默认值: false
   */
  value: { type: Boolean, default: false },
  /**
   * 绑定值，展示/关闭幕帘。
   * 默认值: false
   */
  modelValue: { type: Boolean, default: false },
  /**
   * 关闭按钮位置。
   * 可选值: 'inset' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
   * 默认值: 'inset'
   */
  closePosition: { type: String as PropType<ClosePosition>, default: 'inset' },
  /**
   * 幕帘图片地址；旧版注释写“必须使用网络地址”，但旧 Demo 使用本地图片，本地静态资源同样支持。
   * 默认值: undefined
   */
  src: String,
  /**
   * 幕帘图片点击后跳转的页面地址。
   * 默认值: undefined
   */
  to: String,
  /**
   * 幕帘图片宽度（px）。未设置、0 或非法值时保持图片自然尺寸。
   * 默认值: undefined
   */
  width: Number,
  /**
   * 点击遮罩是否关闭。
   * 默认值: false
   */
  closeOnClickModal: { type: Boolean, default: false },
  /**
   * 关闭时是否将弹出层隐藏（display: none）。
   * 默认值: true
   */
  hideWhenClose: { type: Boolean, default: true },
  /**
   * 设置层级。
   * 默认值: 10
   */
  zIndex: { type: Number, default: 10 },
  /**
   * 自定义关闭按钮的类名。
   * 默认值: ''
   */
  customCloseClass: { type: String, default: '' },
  /**
   * 自定义关闭按钮的样式，作用在实际可见的图标节点上。
   * 默认值: ''
   */
  customCloseStyle: { type: String, default: '' },
  /**
   * 是否从页面中脱离出来；透传给 Popup，缺少页面宿主时由 Popup 报错。
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false },
  /**
   * 开启长按图片显示识别小程序码菜单，仅在微信小程序平台绑定。
   * 默认值: false
   */
  showMenuByLongpress: { type: Boolean, default: false },
  /**
   * 点击图片是否关闭幕帘。
   * 默认值: true
   */
  closeOnClick: { type: Boolean, default: true }
}

export type CurtainProps = ExtractPropTypes<typeof curtainProps>
