import type { ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'

export const colProps = {
  ...baseProps,
  /**
   * 列元素宽度（栅格占据的列数，共 24 列）。
   * 类型: number
   * 默认值: 24
   */
  span: { type: Number, default: 24 },
  /**
   * 列元素偏移距离（栅格左侧的间隔列数）。
   * 类型: number
   * 默认值: 0
   */
  offset: { type: Number, default: 0 }
}

export type ColProps = ExtractPropTypes<typeof colProps>
