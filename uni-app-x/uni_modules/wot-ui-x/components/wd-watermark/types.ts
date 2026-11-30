import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 水印字体样式，可选值：normal | italic | oblique。 */
export type WatermarkFontStyle = 'normal' | 'italic' | 'oblique'

/** 水印布局，可选值：grid | staggered。 */
export type WatermarkLayout = 'grid' | 'staggered'

/**
 * 水印属性。
 *
 * 与原 `src/uni_modules/wot-ui/components/wd-watermark/types.ts` 逐项一致：
 * 组件没有对外事件、公开方法或内容插槽，本轮也不新增防篡改/内容包裹 API。
 * `opacity` 默认 undefined，由组件读取主题令牌（旧 `--wot-watermark-opacity`，
 * 回退 `$opacity-dimmer` = 0.6）后输出具体值。
 */
export const watermarkProps = {
  ...baseProps,
  /**
   * 显示内容。
   * 类型: string
   * 默认值: ''
   */
  content: { type: String, default: '' },
  /**
   * 显示图片的地址，支持网络图片和 base64。
   * 类型: string
   * 默认值: ''
   */
  image: { type: String, default: '' },
  /**
   * 图片高度，单位 px。
   * 类型: number
   * 默认值: 100
   */
  imageHeight: { type: Number, default: 100 },
  /**
   * 图片宽度，单位 px。
   * 类型: number
   * 默认值: 100
   */
  imageWidth: { type: Number, default: 100 },
  /**
   * X 轴间距，单位 px。
   * 类型: number
   * 默认值: 0
   */
  gutterX: { type: Number, default: 0 },
  /**
   * Y 轴间距，单位 px。
   * 类型: number
   * 默认值: 0
   */
  gutterY: { type: Number, default: 0 },
  /**
   * 单个水印画布宽度，单位 px。
   * 类型: number
   * 默认值: 100
   */
  width: { type: Number, default: 100 },
  /**
   * 单个水印画布高度，单位 px。
   * 类型: number
   * 默认值: 100
   */
  height: { type: Number, default: 100 },
  /**
   * 是否为全屏水印。
   * 类型: boolean
   * 默认值: true
   */
  fullScreen: { type: Boolean, default: true },
  /**
   * 水印字体颜色。
   * 类型: string
   * 默认值: '#C9CBD4'
   */
  color: { type: String, default: '#C9CBD4' },
  /**
   * 水印字体大小，单位 px。
   * 类型: number
   * 默认值: 14
   */
  size: { type: Number, default: 14 },
  /**
   * 水印字体样式。
   * 类型: WatermarkFontStyle
   * 可选值: 'normal' | 'italic' | 'oblique'
   * 默认值: 'normal'
   */
  fontStyle: { type: String as PropType<WatermarkFontStyle>, default: 'normal' },
  /**
   * 水印字体的粗细。
   * 类型: string | number
   * 默认值: 'normal'
   */
  fontWeight: { type: [String, Number] as PropType<string | number>, default: 'normal' },
  /**
   * 水印字体系列。
   * 类型: string
   * 默认值: 'PingFang SC'
   */
  fontFamily: { type: String, default: 'PingFang SC' },
  /**
   * 水印旋转角度。
   * 类型: number
   * 默认值: -25
   */
  rotate: { type: Number, default: -25 },
  /**
   * 自定义层级。
   * 类型: number
   * 默认值: 1100
   */
  zIndex: { type: Number, default: 1100 },
  /**
   * 自定义透明度，取值 0~1；不传时使用主题令牌。
   * 类型: number
   * 默认值: undefined
   */
  opacity: Number,
  /**
   * 水印布局。
   * 类型: WatermarkLayout
   * 可选值: 'grid' | 'staggered'
   * 默认值: 'grid'
   */
  layout: { type: String as PropType<WatermarkLayout>, default: 'grid' }
}

export type WatermarkProps = ExtractPropTypes<typeof watermarkProps>
