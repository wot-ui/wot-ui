import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 列的对齐方式。 */
export type TableColumnAlign = 'left' | 'center' | 'right'
/** 列的固定方向：true 与 'left' 固定在左侧，'right' 固定在右侧。 */
export type TableColumnFixed = boolean | 'left' | 'right'
/** 归一化后的列固定方向。 */
export type TableColumnFixedPosition = 'left' | 'right' | false
/** 列的排序方向：0 未排序，1 升序，-1 降序。 */
export type SortDirection = 0 | 1 | -1

/**
 * 索引列配置。旧版允许 boolean 或部分列配置；prop 由表格内部生成，不接受外部覆盖。
 */
export interface TableIndexConfig {
  /** 表头文案，默认“序号”。 */
  label?: string
  /** 列宽，默认 100rpx；支持 number/px/rpx/%/calc(百分比 ± px)。 */
  width?: string | number
  /** 是否支持排序，默认 false。 */
  sortable?: boolean
  /** 是否固定列，支持 true / 'left' / 'right'，默认 false。 */
  fixed?: TableColumnFixed
  /** 对齐方式，默认 left。 */
  align?: TableColumnAlign
}

/** span-method 参数。行列索引均为包含索引列在内的绝对下标。 */
export interface SpanMethodParams {
  /** 当前行的原始数据对象。 */
  row: Record<string, any>
  /** 当前列的最小描述。 */
  column: { prop: string; label: string }
  /** 当前行下标，从 0 开始。 */
  rowIndex: number
  /** 当前列下标，从 0 开始（显示索引列时用户列从 1 开始）。 */
  columnIndex: number
}

/** span-method 返回值；0 表示该单元格被合并隐藏。 */
export interface SpanMethodResult {
  rowspan: number
  colspan: number
}

/** 合并单元格回调；返回 void 时按 { rowspan: 1, colspan: 1 } 处理。 */
export type SpanMethod = (params: SpanMethodParams) => SpanMethodResult | void

export const tableProps = {
  ...baseProps,
  /**
   * 表格显示的数据数组。表格不排序、不复制行对象。
   * 类型: Record<string, any>[]
   */
  data: { type: Array as PropType<Record<string, any>[]>, required: true as const },
  /**
   * 是否显示边框。
   * 默认值: true
   */
  border: { type: Boolean, default: true },
  /**
   * 是否显示斑马纹。
   * 默认值: true
   */
  stripe: { type: Boolean, default: true },
  /**
   * 表格最大高度；设置后启用纵向滚动。
   * 类型: string | number
   */
  height: { type: [String, Number] as PropType<string | number>, default: undefined },
  /**
   * 是否显示表头。
   * 默认值: true
   */
  showHeader: { type: Boolean, default: true },
  /**
   * 单元格文本是否超过两行省略。非省略模式由内容撑开行高。
   * 默认值: false
   */
  ellipsis: { type: Boolean, default: false },
  /**
   * 是否显示索引列；传入对象可覆盖文案、宽度、排序、固定和对齐。
   * 类型: boolean | TableIndexConfig
   * 默认值: false
   */
  index: {
    type: [Object, Boolean] as PropType<boolean | TableIndexConfig>,
    default: false
  },
  /**
   * 是否固定表头。
   * 默认值: true
   */
  fixedHeader: { type: Boolean, default: true },
  /**
   * 合并单元格回调。
   * 类型: SpanMethod
   */
  spanMethod: { type: Function as PropType<SpanMethod>, default: undefined },
  /**
   * 是否开启虚拟滚动；只渲染可视区及 buffer 内的行。
   * 默认值: false
   */
  virtual: { type: Boolean, default: false },
  /**
   * 行高。虚拟滚动按该值定位；非虚拟模式下作为最小行高，内容更高时仍会撑开。
   * 类型: number | string（数字字符串、px 字符串）
   * 默认值: 44
   */
  rowHeight: { type: [Number, String] as PropType<string | number>, default: 44 },
  /**
   * 可视区上下各额外预渲染的行数；小数向下取整，负数归零，非有限值按 5，支持 0。
   * 类型: number | string
   * 默认值: 5
   */
  buffer: { type: [Number, String] as PropType<string | number>, default: 5 },
  /**
   * 数据为空时的提示文案；未传入时使用当前 locale 默认文案（zh-CN 为“暂无数据”）。
   * 类型: string
   * 默认值: ''
   */
  emptyText: { type: String, default: '' },
  /**
   * 数据为空时是否展示默认空状态；设为 false 可保留空白表现或在外部 loading 期间避免闪烁空态。
   * 默认值: true
   */
  showEmpty: { type: Boolean, default: true }
}

export type TableProps = ExtractPropTypes<typeof tableProps>

/** 列注册后提供给表头/布局的最小只读数据。 */
export interface TableColumnData {
  id: string
  prop: string
  label: string
  /** 原始宽度值，排序事件原样回传。 */
  width: string | number
  sortable: boolean
  fixed: TableColumnFixed
  align: TableColumnAlign
}

/** sort-method 事件参数；宽度与 fixed 保留列上的原始值。 */
export interface TableSortColumn {
  prop: string
  label: string
  width: string | number
  sortable: boolean
  align: TableColumnAlign
  sortDirection: SortDirection
  fixed: TableColumnFixed
}

/** 表头单元格布局。 */
export interface TableHeaderColumn extends TableColumnData {
  index: number
  /** 解析后的像素宽度。 */
  pixelWidth: number
  /** 解析后的像素左偏移，未计入横向滚动。 */
  left: number
  /** 解析后的像素右偏移（距内容区右边缘距离），未计入横向滚动。 */
  right: number
  /** 归一化后的固定方向。 */
  fixedPosition: TableColumnFixedPosition
  sortDirection: SortDirection
  isLast: boolean
  /** 是否为最后一个左侧固定列。 */
  isLastFixed: boolean
  /** 是否为第一个右侧固定列。 */
  isFirstFixedRight: boolean
}
