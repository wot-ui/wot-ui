import type { ExtractPropTypes } from 'vue'
import type { PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { TableColumnAlign, TableColumnFixed } from '../wd-table/types'

/** 与表格共用的对齐及固定方向类型。 */
export type { TableColumnAlign as TableColumnAlignType, TableColumnFixed }

export const tableColumnProps = {
  ...baseProps,
  /**
   * 列对应的数据字段名。重复 prop 的列读取同一份数据，但身份仍由各自实例区分。
   * 类型: string
   */
  prop: { type: String, required: true as const },
  /**
   * 列的表头标题。
   * 类型: string
   */
  label: { type: String, required: true as const },
  /**
   * 列宽。支持 number、px、rpx、百分比与 calc(百分比 ± px)；无法解析时回退 100px 并告警。
   * 类型: string | number
   * 默认值: 100
   */
  width: { type: [String, Number] as PropType<string | number>, default: 100 },
  /**
   * 是否开启列排序。
   * 默认值: false
   */
  sortable: { type: Boolean, default: false },
  /**
   * 是否固定列；true 或 'left' 固定在左侧，'right' 固定在右侧。
   * 类型: boolean | 'left' | 'right'
   * 默认值: false
   */
  fixed: { type: [Boolean, String] as PropType<TableColumnFixed>, default: false },
  /**
   * 列对齐方式。
   * 可选值: 'left' | 'center' | 'right'
   * 默认值: 'left'
   */
  align: { type: String as PropType<TableColumnAlign>, default: 'left' }
}

export type TableColumnProps = ExtractPropTypes<typeof tableColumnProps>
