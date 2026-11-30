import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 加载指示器形态。 */
export type LoadingType = 'circular' | 'spinner' | 'dots' | 'wave'
/** 指示器与文字的排列方向。 */
export type LoadingDirection = 'horizontal' | 'vertical'

export const loadingProps = {
  ...baseProps,
  /**
   * 指示器外部样式类。
   * 默认值: ''
   */
  customSpinnerClass: { type: String, default: '' },
  /**
   * 加载指示器类型。
   * 可选值: 'circular' | 'spinner' | 'dots' | 'wave'
   * 默认值: 'circular'
   */
  type: { type: String as PropType<LoadingType>, default: 'circular' },
  /**
   * 指示器和文字颜色，须为具体颜色值。
   * 默认值: 继承主题 loadingColorMain
   */
  color: String,
  /**
   * 指示器尺寸，数字按 px 处理。
   * 默认值: 继承主题 loadingSize（28px）
   */
  size: [String, Number],
  /**
   * 指示器与文字的排列方向。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 'vertical'
   */
  direction: { type: String as PropType<LoadingDirection>, default: 'vertical' },
  /**
   * 加载文案，默认插槽优先。
   * 默认值: undefined
   */
  text: String
}
export type LoadingProps = ExtractPropTypes<typeof loadingProps>
