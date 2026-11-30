import type { CSSProperties, ExtractPropTypes, PropType } from 'vue'

/**
 * 骨架图主题样式。
 * @type {'text' | 'avatar' | 'paragraph' | 'image'}
 */
export type SkeletonTheme = 'text' | 'avatar' | 'paragraph' | 'image'

/**
 * 骨架图加载动画类型。
 * 旧版类型只声明 gradient/flashed，运行时还接受空字符串表示无动画，这里保持该运行时契约。
 * @type {'gradient' | 'flashed' | ''}
 */
export type SkeletonAnimation = 'gradient' | 'flashed' | ''

/**
 * customClass 支持的三种形态，与旧版声明一致。
 */
export type SkeletonClassValue = string | Record<string, boolean> | SkeletonClassValue[]

/**
 * 骨架图行列配置对象。
 * 只消费 type/size/width/height/margin/background/marginLeft/marginRight/borderRadius/backgroundColor，
 * 其余字段原样保留但不参与样式。
 */
export type SkeletonRowColObj = {
  /** 占位符类型 */
  type?: 'rect' | 'circle' | 'text'
  /** 占位符宽高（正方形） */
  size?: string | number
  /** 占位符宽度 */
  width?: string | number
  /** 占位符高度 */
  height?: string | number
  /** 占位符外边距（简写） */
  margin?: string | number
  /** 占位符背景色 */
  background?: string
  /** 占位符左外边距 */
  marginLeft?: string | number
  /** 占位符右外边距 */
  marginRight?: string | number
  /** 占位符圆角半径 */
  borderRadius?: string | number
  /** 占位符背景色（等同于 background，优先级更高） */
  backgroundColor?: string
  /** 其他自定义属性 */
  [key: string]: any
}

/**
 * 骨架图行列配置类型。
 * number 在旧源码中只生成一列，不按数值展开列数。
 */
export type SkeletonRowCol = number | SkeletonRowColObj | Array<SkeletonRowColObj>

export const skeletonProps = {
  /**
   * 骨架图风格。
   * 可选值: 'text' | 'avatar' | 'paragraph' | 'image'
   * 默认值: 'text'
   */
  theme: { type: String as PropType<SkeletonTheme>, default: 'text' },

  /**
   * 行列配置，用于自定义骨架图的行列数量及各项样式。
   * 非空时优先于 theme；number 只生成一列。
   * 默认值: []
   */
  rowCol: { type: Array as PropType<SkeletonRowCol[]>, default: () => [] },

  /**
   * 是否显示骨架图（加载中）。
   * 默认值: true
   */
  loading: { type: Boolean, default: true },

  /**
   * 加载动画类型。
   * 可选值: 'gradient' | 'flashed' | ''
   * 默认值: ''（无动画）
   */
  animation: { type: String as PropType<SkeletonAnimation>, default: '' },

  /**
   * 自定义样式类名。
   * 类型: string | string[] | Record<string, boolean>
   * 默认值: ''
   */
  customClass: { type: [String, Array, Object], default: '' },

  /**
   * 自定义内联样式；保持旧版 CSSProperties 类型，不窄化为 string。
   * 默认值: {}
   */
  customStyle: { type: Object as PropType<CSSProperties>, default: () => ({}) }
}

export type SkeletonProps = ExtractPropTypes<typeof skeletonProps>
