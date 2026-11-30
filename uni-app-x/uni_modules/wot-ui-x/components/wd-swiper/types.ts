import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { SwiperNavProps } from '../wd-swiper-nav/types'
import type { ImageMode } from '../wd-img/types'

/**
 * 轮播滑动方向。
 * 类型: 'horizontal' | 'vertical'
 */
export type DirectionType = 'horizontal' | 'vertical'

/**
 * 切换动画。
 * 类型: 'default' | 'linear' | 'easeInCubic' | 'easeOutCubic' | 'easeInOutCubic'
 */
export type EasingType = 'default' | 'linear' | 'easeInCubic' | 'easeOutCubic' | 'easeInOutCubic'

/**
 * 指示器位置。
 */
export type IndicatorPositionType = 'left' | 'top-left' | 'top' | 'top-right' | 'bottom-left' | 'bottom' | 'bottom-right' | 'right'

/**
 * first：第一个滑块。
 * current：实时的当前滑块。
 * highest：高度最大的滑块。
 * none：不根据滑块调整高度，容器高度取决于自身样式。
 */
export type AdjustHeightType = 'first' | 'current' | 'highest' | 'none'

/** 资源类型。 */
export type SwiperItemType = 'image' | 'video'

/** 单个轮播资源；额外字段原样保留，供 valueKey / textKey 读取。 */
export interface SwiperItem {
  [key: string]: any
  /** 图片、视频等资源地址。 */
  value?: string
  /** 视频资源的封面。 */
  poster?: string
  /** 资源文件类型，显式设置时优先于 URL 识别。 */
  type?: SwiperItemType
  /** 标题，textKey 可改写读取字段。 */
  text?: string
}

/**
 * 指示器配置，所有字段均可选。
 * 旧版实际只消费 type / minShowNum / showControls 三个字段；其余字段即使传入也不影响内置指示器。
 */
export type SwiperIndicatorProps = Partial<SwiperNavProps>

export const swiperProps = {
  ...baseProps,

  /**
   * 是否自动播放轮播图。
   * 默认值: true
   */
  autoplay: { type: Boolean, default: true },

  /**
   * 当前轮播在哪一项（下标）。
   * 默认值: 0
   */
  current: { type: Number, default: 0 },

  /**
   * 轮播滑动方向。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 'horizontal'
   */
  direction: { type: String as PropType<DirectionType>, default: 'horizontal' },

  /**
   * 同时显示的滑块数量。
   * 默认值: 1
   */
  displayMultipleItems: { type: Number, default: 1 },
  /** 仅首次按当前及邻近项加载内置媒体；已加载项保留状态，默认 false。不卸载自定义插槽。 */
  lazyLoad: { type: Boolean, default: false },

  /**
   * 滑动动画时长，单位为毫秒。
   * 默认值: 300
   */
  duration: { type: Number, default: 300 },

  /**
   * 指定 swiper 切换缓动动画类型。
   * 可选值: 'default' | 'linear' | 'easeInCubic' | 'easeOutCubic' | 'easeInOutCubic'
   * 默认值: 'default'
   */
  easingFunction: { type: String as PropType<EasingType>, default: 'default' },

  /**
   * 轮播的高度，数字按 px 处理。
   * 类型: string | number
   * 默认值: '192'
   */
  height: { type: [String, Number] as PropType<string | number>, default: '192' },

  /**
   * 轮播间隔时间，单位为毫秒。
   * 默认值: 5000
   */
  interval: { type: Number, default: 5000 },

  /**
   * 图片列表，可以是资源对象数组或字符串数组。
   * 类型: (string | SwiperItem)[]
   * 默认值: []
   */
  list: { type: Array as PropType<(string | SwiperItem)[]>, default: () => [] as (string | SwiperItem)[] },

  /**
   * 是否循环播放轮播图。
   * 默认值: true
   */
  loop: { type: Boolean, default: true },

  /**
   * 视频是否循环播放。
   * 默认值: true
   */
  videoLoop: { type: Boolean, default: true },

  /**
   * 视频是否静音播放。
   * 默认值: true
   */
  muted: { type: Boolean, default: true },

  /**
   * 后边距，数字按 px 处理。
   * 类型: string | number
   * 默认值: '0'
   */
  nextMargin: { type: [String, Number] as PropType<string | number>, default: '0' },

  /**
   * 页码信息展示位置。
   * 默认值: 'bottom'
   */
  indicatorPosition: { type: String as PropType<IndicatorPositionType>, default: 'bottom' },

  /**
   * 前边距，数字按 px 处理。
   * 类型: string | number
   * 默认值: '0'
   */
  previousMargin: { type: [String, Number] as PropType<string | number>, default: '0' },

  /**
   * 轮播圆角，数字按 px 处理。
   * 类型: string | number
   * 默认值: undefined（落到轮播圆角令牌，默认 0px）
   */
  radius: [String, Number] as PropType<string | number>,

  /**
   * 是否应用边距到第一个、最后一个元素。
   * 旧版透传原生 snap-to-edge；uni-app x 的 swiper 无该属性，当前不生效，
   * 仅保留属性以维持旧 API 形状，不伪造平台能力。
   * 默认值: false
   */
  snapToEdge: { type: Boolean, default: false },

  /**
   * 指示器全部配置，可以是布尔值或指示器配置对象。
   * 类型: boolean | SwiperIndicatorProps
   * 默认值: true
   */
  indicator: { type: [Boolean, Object] as PropType<boolean | SwiperIndicatorProps>, default: true },

  /**
   * 图片裁剪、缩放的模式。
   * 默认值: 'aspectFill'
   */
  imageMode: { type: String as PropType<ImageMode>, default: 'aspectFill' },

  /**
   * 开启长按图片显示识别小程序码菜单，仅微信小程序透传。
   * 默认值: false
   */
  showMenuByLongpress: { type: Boolean, default: false },

  /**
   * 选项对象中，value 对应的 key。
   * 默认值: 'value'
   */
  valueKey: { type: String, default: 'value' },

  /**
   * 选项对象中，标题 text 对应的 key。
   * 默认值: 'text'
   */
  textKey: { type: String, default: 'text' },

  /**
   * 视频是否自动播放；仅当前活动项会收到播放请求，挂载期间的非活动项不会自动开始。
   * 默认值: true
   */
  autoplayVideo: { type: Boolean, default: true },

  /**
   * 切换轮播项时是否停止上一个视频的播放。
   * 默认值: true
   */
  stopPreviousVideo: { type: Boolean, default: true },

  /**
   * 视频播放时是否停止自动轮播。
   * 默认值: false
   */
  stopAutoplayWhenVideoPlay: { type: Boolean, default: false },

  /**
   * 自动以指定滑块的高度为整个容器的高度。
   * 旧版仅支付宝小程序支持；uni-app x 的 Web/微信/App/HarmonyOS swiper 均无 adjust-height，
   * 本轮保留属性并在显式使用非默认值时告警，不把这部分当作已支持能力。
   * 类型: 'first' | 'current' | 'highest' | 'none'
   * 默认值: 'highest'
   */
  adjustHeight: { type: String as PropType<AdjustHeightType>, default: 'highest' },

  /**
   * vertical 为 true 时强制使 adjust-height 生效。
   * 旧版仅支付宝小程序支持；uni-app x 各目标端无对应属性，当前不生效。
   * 默认值: false
   */
  adjustVerticalHeight: { type: Boolean, default: false },

  /**
   * 自定义指示器类名。
   * 默认值: ''
   */
  customIndicatorClass: { type: String, default: '' },

  /**
   * 自定义图片类名。
   * 默认值: ''
   */
  customImageClass: { type: String, default: '' },

  /**
   * 自定义上一个图片类名。
   * 默认值: ''
   */
  customPrevImageClass: { type: String, default: '' },

  /**
   * 自定义下一个图片类名。
   * 默认值: ''
   */
  customNextImageClass: { type: String, default: '' },

  /**
   * 自定义 swiper 子项内媒体类名。
   * 默认值: ''
   */
  customItemClass: { type: String, default: '' },

  /**
   * 自定义上一个子项类名。
   * 默认值: ''
   */
  customPrevClass: { type: String, default: '' },

  /**
   * 自定义下一个子项类名。
   * 默认值: ''
   */
  customNextClass: { type: String, default: '' },

  /**
   * 自定义文字标题类名。
   * 默认值: ''
   */
  customTextClass: { type: String, default: '' },

  /**
   * 自定义文字标题样式。
   * 默认值: ''
   */
  customTextStyle: { type: String, default: '' }
}

/** Swiper 组件属性类型。 */
export type SwiperProps = ExtractPropTypes<typeof swiperProps>
