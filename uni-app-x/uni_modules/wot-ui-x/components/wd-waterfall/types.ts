import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 瀑布流数据项类型。
 */
export type WaterfallItem = Record<string, unknown>

/**
 * 瀑布流分栏模式：
 * - 'auto': 具备预估高度信息时同步分栏，否则按真实列高测量分栏；
 * - 'height': 按已渲染列的真实高度逐项放入最短列；
 * - 'order': 按顺序轮询分栏，零测量同步渲染。
 */
export type WaterfallMode = 'auto' | 'height' | 'order'

/**
 * 响应式列数断点配置（键为最小容器宽度 px，值为对应列数）。
 */
export type WaterfallColumnBreakpoints = Record<number, number>

/**
 * 列数配置类型（固定列数或响应式断点映射）。
 */
export type WaterfallColumnOption = number | WaterfallColumnBreakpoints

/**
 * 单项预估高度计算函数。
 */
export type WaterfallEstimateHeight = (item: WaterfallItem, index: number) => number

/**
 * 内部渲染条目结构。
 */
export interface WaterfallEntry {
  /** 当前渲染项等待加载时使用的令牌；无需通知时为空。 */
  loadToken: string
  /** 内部唯一键 */
  key: string
  /** 原始数据项 */
  item: WaterfallItem
  /** 在原始 list 中的索引 */
  index: number
  /** 是否为通栏跨列项 */
  isSpan?: boolean
}

/**
 * 内部渲染分段结构（支持通栏跨列与多列流交替排布）。
 */
export interface WaterfallSection {
  /** 分段类型 */
  type: 'masonry' | 'span'
  /** 分段唯一键 */
  key: string
  /** 多列分段的列数据（仅 masonry） */
  columns: WaterfallEntry[][]
  /** 通栏分段的单项数据（仅 span） */
  entry?: WaterfallEntry
}

/**
 * 列变化 / 加载完成事件载荷。
 */
export interface WaterfallChangePayload {
  /** 当前合并后的各列数据数组（不含通栏项） */
  columns: WaterfallItem[][]
  /** 当前已渲染总条目数（含通栏项） */
  total: number
  /** 当前生效列数 */
  columnCount: number
}

/**
 * 单项点击事件载荷。
 */
export interface WaterfallItemClickPayload {
  /** 当前数据项 */
  item: WaterfallItem
  /** 在原始 list 中的索引 */
  index: number
  /** 所在列索引（通栏项为 0） */
  columnIndex: number
  /** 在当前列中的索引（通栏项为 0） */
  itemIndex: number
  /** 是否为通栏跨列项 */
  isSpan: boolean
}

/**
 * Waterfall 组件属性定义。
 */
export const waterfallProps = {
  ...baseProps,
  /**
   * 瀑布流数据源。
   * 类型: WaterfallItem[]
   * 默认值: []
   */
  list: {
    type: Array as PropType<WaterfallItem[]>,
    default: () => []
  },
  /**
   * 列数（最小为 1），支持数字或响应式宽度断点对象。
   * 类型: number | WaterfallColumnBreakpoints
   * 默认值: 2
   */
  column: {
    type: [Number, Object] as PropType<WaterfallColumnOption>,
    default: 2
  },
  /**
   * 列间距，数字默认单位为 px。
   * 类型: number | string
   * 默认值: 8
   */
  columnGap: {
    type: [Number, String] as PropType<number | string>,
    default: 8
  },
  /**
   * 行间距（同列相邻项及通栏项间距），数字默认单位为 px。
   * 类型: number | string
   * 默认值: 8
   */
  rowGap: {
    type: [Number, String] as PropType<number | string>,
    default: 8
  },
  /**
   * 数据项唯一标识字段名，用于识别增量追加、原地更新和局部删除。
   * 类型: string
   * 默认值: 'id'
   */
  idKey: {
    type: String,
    default: 'id'
  },
  /**
   * 分栏排版模式。
   * 可选值: 'auto' | 'height' | 'order'
   * 默认值: 'auto'
   */
  mode: {
    type: String as PropType<WaterfallMode>,
    default: 'auto'
  },
  /**
   * 自定义单项预估高度函数（单位 px）。
   * 类型: WaterfallEstimateHeight
   * 默认值: undefined
   */
  estimateHeight: Function as PropType<WaterfallEstimateHeight>,
  /**
   * 数据项预估高度字段名，配合 widthKey 可按高宽比估算相对高度。
   * 类型: string
   * 默认值: ''
   */
  heightKey: {
    type: String,
    default: ''
  },
  /**
   * 数据项宽度字段名，需与 heightKey 配合使用。
   * 类型: string
   * 默认值: ''
   */
  widthKey: {
    type: String,
    default: ''
  },
  /**
   * 通栏跨列标识字段名，字段值为真时通过 #span 插槽横跨全宽渲染。
   * 类型: string
   * 默认值: ''
   */
  spanKey: {
    type: String,
    default: ''
  },
  /**
   * 是否启用按列具名插槽（2 列时使用 #left / #right，其余使用 #column）。
   * 类型: boolean
   * 默认值: false
   */
  useColumnSlot: {
    type: Boolean,
    default: false
  },
  /**
   * 真实列高测量模式下，每项插入后等待布局稳定再测量的时间间隔（毫秒）。
   * 类型: number
   * 默认值: 40
   */
  addTime: {
    type: Number,
    default: 40
  },
  /**
   * 真实列高测量模式下，是否等待外部调用 notifyLoad(loadToken) 通知异步内容就绪后再测量下一项。
   * 类型: boolean
   * 默认值: false
   */
  waitLoad: {
    type: Boolean,
    default: false
  },
  /**
   * 开启 waitLoad 时的单步最大等待超时时间（毫秒）。
   * 类型: number
   * 默认值: 1500
   */
  maxWait: {
    type: Number,
    default: 1500
  },
  /**
   * 列容器自定义样式类。
   * 类型: string
   * 默认值: ''
   */
  customColumnClass: {
    type: String,
    default: ''
  },
  /**
   * 子项容器自定义样式类。
   * 类型: string
   * 默认值: ''
   */
  customItemClass: {
    type: String,
    default: ''
  }
}

export type WaterfallProps = ExtractPropTypes<typeof waterfallProps>

export type WaterfallExpose = {
  /** 保留当前数据，强制重新分栏排版 */
  relayout: () => void
  /** 清空内部列数据与待处理队列 */
  clear: () => void
  /** 根据 idKey 移除指定数据项 */
  remove: (id: string | number) => boolean
  /** 通知此令牌对应的数据项内容已就绪 */
  notifyLoad: (loadToken: string) => void
  /** 获取当前活跃分段的各列高度快照 */
  getColumnHeights: () => number[]
}

export type WaterfallInstance = ComponentPublicInstance<WaterfallProps, WaterfallExpose>
