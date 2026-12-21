import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps, makeArrayProp, makeBooleanProp, makeNumberProp, makeNumericProp, makeStringProp } from '../../common/props'

/**
 * 瀑布流数据项类型
 */
export type WaterfallItem = Record<string, any>

/**
 * 瀑布流分栏模式
 * - 'auto': 有预估高度信息时同步分栏，否则按真实列高测量分栏
 * - 'height': 按已渲染列的真实高度逐项放入最短列
 * - 'order': 按顺序轮询分栏，零测量同步渲染
 */
export type WaterfallMode = 'auto' | 'height' | 'order'

/**
 * 响应式列数断点配置（键为最小容器宽度 px，值为对应列数）
 * 示例: { 0: 2, 600: 3, 960: 4 }
 */
export type WaterfallColumnBreakpoints = Record<number, number>

/**
 * 列数配置类型（固定列数或响应式断点映射）
 */
export type WaterfallColumnOption = number | WaterfallColumnBreakpoints

/**
 * 单项预估高度计算函数
 */
export type WaterfallEstimateHeight = (item: WaterfallItem, index: number) => number

/**
 * 内部渲染条目结构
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
 * 内部渲染分段结构（支持通栏跨列与多列流交替排布）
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
 * 列变化 / 加载完成事件载荷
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
 * 单项点击事件载荷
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

export const waterfallProps = {
  ...baseProps,
  /**
   * 瀑布流数据源
   * 类型: WaterfallItem[]
   * 默认值: []
   */
  list: makeArrayProp<WaterfallItem>(),
  /**
   * 列数（最小为 1），支持数字或响应式宽度断点对象（如 { 0: 2, 600: 3, 960: 4 }）
   * 类型: number | WaterfallColumnBreakpoints
   * 默认值: 2
   */
  column: {
    type: [Number, Object] as PropType<WaterfallColumnOption>,
    default: 2
  },
  /**
   * 列间距，数字默认单位为 px
   * 类型: number | string
   * 默认值: 8
   */
  columnGap: makeNumericProp(8),
  /**
   * 行间距（同列相邻项及通栏项间距），数字默认单位为 px
   * 类型: number | string
   * 默认值: 8
   */
  rowGap: makeNumericProp(8),
  /**
   * 数据项唯一标识字段名，用于识别增量追加、原地更新和局部删除
   * 类型: string
   * 默认值: 'id'
   */
  idKey: makeStringProp('id'),
  /**
   * 分栏排版模式
   * 可选值: 'auto' | 'height' | 'order'
   * 默认值: 'auto'
   */
  mode: makeStringProp<WaterfallMode>('auto'),
  /**
   * 自定义单项预估高度函数（单位 px），提供后可在 auto 模式下零延迟同步分栏
   * 类型: WaterfallEstimateHeight
   * 默认值: undefined
   */
  estimateHeight: Function as PropType<WaterfallEstimateHeight>,
  /**
   * 数据项预估高度字段名（如 'height'），配合 widthKey 可按高宽比估算相对高度
   * 类型: string
   * 默认值: ''
   */
  heightKey: makeStringProp(''),
  /**
   * 数据项宽度字段名（如 'width'），需与 heightKey 配合使用
   * 类型: string
   * 默认值: ''
   */
  widthKey: makeStringProp(''),
  /**
   * 通栏跨列标识字段名（如 'fullWidth'），字段值为真时该项横跨所有列渲染，并通过 #span 插槽展示
   * 类型: string
   * 默认值: ''
   */
  spanKey: makeStringProp(''),
  /**
   * 是否启用按列具名插槽（2 列时使用 #left / #right，其余列数使用 #column），可减少小程序深层作用域插槽开销
   * 类型: boolean
   * 默认值: false
   */
  useColumnSlot: makeBooleanProp(false),
  /**
   * 真实列高测量模式下，每项插入后等待布局稳定再测量的时间间隔（毫秒）
   * 类型: number
   * 默认值: 40
   */
  addTime: makeNumberProp(40),
  /**
   * 真实列高测量模式下，是否等待外部通过 notifyLoad(loadToken) 通知图片加载完成再继续测量下一项（超时由 maxWait 兜底）
   * 类型: boolean
   * 默认值: false
   */
  waitLoad: makeBooleanProp(false),
  /**
   * 开启 waitLoad 时的单步最大等待超时时间（毫秒），超时后自动测量继续，不会中断排版
   * 类型: number
   * 默认值: 1500
   */
  maxWait: makeNumberProp(1500),
  /**
   * 列容器自定义样式类
   * 类型: string
   * 默认值: ''
   */
  customColumnClass: makeStringProp(''),
  /**
   * 子项容器自定义样式类
   * 类型: string
   * 默认值: ''
   */
  customItemClass: makeStringProp('')
}

export type WaterfallProps = ExtractPropTypes<typeof waterfallProps>

export type WaterfallExpose = {
  /** 保留当前数据，强制重新分栏排版 */
  relayout: () => void
  /** 清空内部列数据与待处理队列 */
  clear: () => void
  /** 根据 idKey 移除指定数据项 */
  remove: (id: string | number) => boolean
  /** 通知当前图片/异步内容已加载完成，触发等待中的测量立即继续并刷新列高缓存 */
  notifyLoad: (loadToken: string) => void
  /** 获取当前活跃分段的各列高度快照 */
  getColumnHeights: () => number[]
}

export type WaterfallInstance = ComponentPublicInstance<WaterfallProps, WaterfallExpose>
