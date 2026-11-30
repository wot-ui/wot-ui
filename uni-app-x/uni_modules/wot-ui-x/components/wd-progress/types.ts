import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 进度条状态。 */
export type ProgressStatus = 'success' | 'danger' | 'warning'

/** 进度条颜色对象：在 percentage 断点后使用 color。 */
export type ProgressColor = {
  /** 颜色。 */
  color: string
  /** 百分比。 */
  percentage: number
}

/** 百分比文案的位置与对齐方式。 */
export type PercentPosition = {
  /** 内置文案的对齐方式。 */
  align?: 'left' | 'center' | 'right'
  /** 文案位于进度条内部还是外部。 */
  type?: 'inner' | 'outer'
}

export const progressProps = {
  ...baseProps,
  /**
   * 进度条颜色；字符串表示整条使用该颜色，数组按断点切换颜色。
   * 类型: string | string[] | ProgressColor[]
   * 默认值: undefined（走默认色）
   */
  color: { type: [String, Array] as PropType<string | string[] | ProgressColor[]> },
  /**
   * 进度增加或减少 1% 所需毫秒数。
   * 默认值: 30
   */
  duration: { type: Number, default: 30 },
  /**
   * 目标进度数值，最大值 100；越界或 NaN 只告警，不自动修正。
   * 默认值: 0
   */
  percentage: { type: Number, default: 0 },
  /**
   * 是否隐藏百分比文字；隐藏且存在 status 时显示状态图标。
   * 默认值: false
   */
  hideText: { type: Boolean, default: false },
  /**
   * 进度条状态。
   * 可选值: 'success' | 'danger' | 'warning'
   * 默认值: undefined
   */
  status: String as PropType<ProgressStatus>,
  /**
   * 百分比位置配置；整个对象默认 { align: 'right', type: 'outer' }，只传入部分字段时不补齐。
   * 类型: PercentPosition
   */
  percentPosition: {
    type: Object as PropType<PercentPosition>,
    default: () => ({ align: 'right', type: 'outer' })
  }
}

export type ProgressProps = ExtractPropTypes<typeof progressProps>
