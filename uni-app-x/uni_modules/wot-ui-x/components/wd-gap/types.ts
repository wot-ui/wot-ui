import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

export const gapProps = {
  ...baseProps,
  /**
   * 背景颜色，须为具体颜色值。
   * 类型: string
   * 默认外观: transparent（由样式提供，不用内联默认值压住 customClass）
   */
  bgColor: { type: String, default: undefined },
  /**
   * 是否开启底部安全区适配，仅追加 padding-bottom，不改变 height。
   * 类型: boolean
   * 默认值: false
   */
  safeAreaBottom: { type: Boolean, default: false },
  /**
   * 间隔槽高度，数字按 px 处理，字符串原样使用（如 '120rpx'）。
   * 类型: string | number
   * 默认值: 14
   */
  height: { type: [String, Number] as PropType<string | number>, default: 14 }
}

export type GapProps = ExtractPropTypes<typeof gapProps>
