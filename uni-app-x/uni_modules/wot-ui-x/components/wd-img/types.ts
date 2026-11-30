import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 图片填充模式，取值沿用旧版 `wd-img` 与原生 image 的 mode。
 * 其中定位类取值（top/bottom/center/left/right/top left/...）在 App 原生端是否生效需按目标端单独验收，
 * 本组件不把旧值改写成 `aspectFill`。
 */
export type ImageMode =
  | 'scaleToFill'
  | 'aspectFit'
  | 'aspectFill'
  | 'widthFix'
  | 'heightFix'
  | 'top'
  | 'bottom'
  | 'center'
  | 'left'
  | 'right'
  | 'top left'
  | 'top right'
  | 'bottom left'
  | 'bottom right'

/** 图片加载状态；失败时原生 image 会被卸载，src 变化后重新进入 loading。 */
export type ImageStatus = 'loading' | 'success' | 'error'

export const imgProps = {
  ...baseProps,
  /**
   * 图片自定义类名。
   * 默认值: ''
   */
  customImage: { type: String, default: '' },
  /**
   * 图片链接。
   * 默认值: undefined
   */
  src: String,
  /**
   * 预览图片链接，未设置时预览当前图片。
   * 默认值: undefined
   */
  previewSrc: String,
  /**
   * 是否显示为圆形。
   * 默认值: false
   */
  round: { type: Boolean, default: false },
  /**
   * 填充模式。
   * 可选值: 'scaleToFill' | 'aspectFit' | 'aspectFill' | 'widthFix' | 'heightFix' | 'top' | 'bottom' | 'center' | 'left' | 'right' | 'top left' | 'top right' | 'bottom left' | 'bottom right'
   * 默认值: 'scaleToFill'
   */
  mode: { type: String as PropType<ImageMode>, default: 'scaleToFill' },
  /**
   * 是否懒加载。
   * 默认值: false
   */
  lazyLoad: { type: Boolean, default: false },
  /**
   * 宽度，数字按 px 处理；显式 0 保留为 0，不回退默认值。
   * 类型: string | number
   */
  width: [String, Number] as PropType<string | number>,
  /**
   * 高度，数字按 px 处理；显式 0 保留为 0，不回退默认值。
   * 类型: string | number
   */
  height: [String, Number] as PropType<string | number>,
  /**
   * 圆角大小，数字按 px 处理。
   * 类型: string | number
   */
  radius: [String, Number] as PropType<string | number>,
  /**
   * 是否允许预览，仅在图片加载成功且存在 src 时调用 `uni.previewImage`。
   * 默认值: false
   */
  enablePreview: { type: Boolean, default: false },
  /**
   * 长按显示识别小程序码菜单，仅微信小程序平台透传。
   * 默认值: false
   */
  showMenuByLongpress: { type: Boolean, default: false },
  /**
   * 加载中是否展示 loading 占位。
   * 默认值: true
   */
  showLoading: { type: Boolean, default: true },
  /**
   * 加载失败是否展示 error 占位。
   * 默认值: true
   */
  showError: { type: Boolean, default: true }
}

export type ImgProps = ExtractPropTypes<typeof imgProps>
