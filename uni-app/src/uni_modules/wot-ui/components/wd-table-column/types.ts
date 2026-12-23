import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { makeBooleanProp, makeNumericProp, makeRequiredProp, makeStringProp } from '../../common/props'

/**
 * 列的对齐方式
 * 可选值: 'left' | 'center' | 'right'
 */
export type AlignType = 'left' | 'center' | 'right'

/**
 * 列的固定方向配置
 * 可选值: boolean | 'left' | 'right'
 * true 等同于 'left'
 */
export type TableColumnFixed = boolean | 'left' | 'right'

/**
 * 归一化后的列固定方向
 * 可选值: 'left' | 'right' | false
 */
export type TableColumnFixedPosition = 'left' | 'right' | false

/**
 * 将列的 fixed 配置归一化为具体的固定方向
 * @param fixed - 列的 fixed 属性值
 * @returns 'left' | 'right' | false
 */
export function resolveFixedPosition(fixed?: TableColumnFixed): TableColumnFixedPosition {
  if (fixed === true || fixed === 'left') return 'left'
  if (fixed === 'right') return 'right'
  return false
}

/**
 * 列的排序方向
 * 可选值: 0（未排序） | 1（升序） | -1（降序）
 */
export type SortDirection = 0 | 1 | -1

/**
 * 表格列配置信息，用于排序事件回调等场景
 */
export interface TableColumn {
  /** 列对应的数据字段名 */
  prop: string
  /** 列的表头标题 */
  label: string
  /** 列宽度 */
  width: string | number
  /** 是否开启列排序 */
  sortable?: boolean
  /**
   * 列的对齐方式
   * 可选值: 'left' | 'center' | 'right'
   */
  align?: AlignType
  /**
   * 当前排序方向
   * 可选值: 0（未排序） | 1（升序） | -1（降序）
   */
  sortDirection: SortDirection
  /** 是否固定本列，支持 true / 'left' / 'right' */
  fixed?: TableColumnFixed
}

export const tableColumnProps = {
  /**
   * 列对应的数据字段名
   * 类型: string
   */
  prop: makeRequiredProp(String),
  /**
   * 列的表头标题
   * 类型: string
   */
  label: makeRequiredProp(String),
  /**
   * 列宽度
   * 类型: string | number
   * 默认值: 100
   */
  width: makeNumericProp(100),
  /**
   * 是否开启列排序
   * 默认值: false
   */
  sortable: makeBooleanProp(false),
  /**
   * 是否固定本列，true 或 'left' 固定在左侧，'right' 固定在右侧
   * 类型: boolean | 'left' | 'right'
   * 默认值: false
   */
  fixed: {
    type: [Boolean, String] as PropType<TableColumnFixed>,
    default: false
  },
  /**
   * 列的对齐方式
   * 可选值: 'left' | 'center' | 'right'
   * 默认值: 'left'
   */
  align: makeStringProp<AlignType>('left')
}

/** 表格列 Props 类型 */
export type TableColumnProps = ExtractPropTypes<typeof tableColumnProps>

/** 表格列组件实例类型 */
export type TableColumnInstance = ComponentPublicInstance<TableColumnProps>
