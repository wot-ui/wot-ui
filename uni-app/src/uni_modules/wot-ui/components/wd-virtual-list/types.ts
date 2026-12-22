import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps, makeArrayProp, makeBooleanProp, makeNumberProp, makeNumericProp, makeStringProp } from '../../common/props'

/** 列表项稳定键类型 */
export type VirtualListKey = string | number

/** 列表项稳定键配置：字段名或提取函数 */
export type VirtualListItemKey = string | ((item: any, index: number) => VirtualListKey)

/** 列表项复用类型配置（供多模板回收场景区分复用池） */
export type VirtualListItemType = number | string | ((item: any, index: number) => number | string)

/** 滚动定位对齐方式 */
export type VirtualListScrollAlign = 'start' | 'center' | 'end' | 'nearest'

/** 像素偏移滚动配置 */
export interface VirtualListScrollOptions {
  /** 是否启用滚动动画；未传入时跟随组件 scrollWithAnimation 属性 */
  animated?: boolean
}

/** 按索引滚动配置 */
export interface VirtualListScrollToIndexOptions extends VirtualListScrollOptions {
  /** 目标项在视口中的对齐方式，默认 'start' */
  align?: VirtualListScrollAlign
}

/** 当前可视与渲染窗口信息 */
export interface VirtualListVisibleRange {
  /** 含 buffer 的起始渲染索引 */
  startIndex: number
  /** 含 buffer 的结束渲染索引（空列表为 -1） */
  endIndex: number
  /** 不含 buffer 的视口起始可见索引 */
  visibleStartIndex: number
  /** 不含 buffer 的视口结束可见索引（空列表为 -1） */
  visibleEndIndex: number
  /** 数据总条数 */
  total: number
  /** 当前实际渲染的列表项数量 */
  renderedCount: number
}

/** scroll 事件回调参数 */
export interface VirtualListScrollPayload {
  /** 当前纵向滚动偏移量（px） */
  scrollTop: number
  /** 列表内容总高度（px） */
  scrollHeight: number
  /** 当前滚动容器视口高度（px） */
  viewportHeight: number
  /** 含 buffer 的起始渲染索引 */
  startIndex: number
  /** 含 buffer 的结束渲染索引 */
  endIndex: number
  /** 不含 buffer 的视口起始可见索引 */
  visibleStartIndex: number
  /** 不含 buffer 的视口结束可见索引 */
  visibleEndIndex: number
}

/** item-click 事件回调参数 */
export interface VirtualListItemClickPayload<T = any> {
  /** 被点击项的数据对象 */
  item: T
  /** 被点击项在原数组中的索引 */
  index: number
  /** 被点击项解析后的稳定键 */
  itemKey: VirtualListKey
}

/** 内部渲染槽位结构 */
export interface VirtualListRenderSlot<T = any> {
  /** 业务稳定键（有效项为解析后的业务键，占位槽位为哨兵字符串） */
  key: VirtualListKey
  /** v-for 渲染 key（非微信端为稳定业务键；微信循环缓冲为固定槽位序号，避免重排时同名作用域插槽被丢弃） */
  renderKey: VirtualListKey
  /** 数据项在原数组中的索引（占位槽位为 -1） */
  index: number
  /** 数据项引用（占位槽位为 undefined） */
  item: T | undefined
  /** 距离列表顶部的像素偏移（px） */
  offset: number
  /** 是否为有效渲染项 */
  active: boolean
}

export const virtualListProps = {
  ...baseProps,
  /**
   * 外部列表数据源（组件内部不修改或深拷贝该数组）
   * 类型: any[]
   * 默认值: []
   */
  data: makeArrayProp<any>(),
  /**
   * 固定单行高度，支持数字（单位 px）以及 px / rpx 字符串
   * 类型: number | string
   * 默认值: 44
   */
  itemHeight: makeNumericProp(44),
  /**
   * 列表项稳定业务键，支持对象字段名（如 'id'）或提取函数 `(item, index) => key`
   * 强烈建议传入稳定唯一键，避免数据增删重排或小程序插槽复用时串状态
   * 类型: string | ((item: any, index: number) => string | number)
   * 默认值: undefined
   */
  itemKey: {
    type: [String, Function] as PropType<VirtualListItemKey>,
    default: undefined
  },
  /**
   * 滚动容器高度，支持数字（单位 px）以及 px / rpx / % / vh 等合法 CSS 高度值
   * 类型: number | string
   * 默认值: '100%'
   */
  height: makeNumericProp('100%'),
  /**
   * 可视区域上下各额外预渲染的缓冲项数（overscan）
   * 小数向下取整，负数归零，非有限值回退默认值 5；支持设为 0
   * 类型: number | string
   * 默认值: 5
   */
  buffer: makeNumericProp(5),
  /**
   * 距顶部多少像素时触发 scrolltoupper 事件
   * 类型: number
   * 默认值: 50
   */
  upperThreshold: makeNumberProp(50),
  /**
   * 距底部多少像素时触发 scrolltolower 事件
   * 类型: number
   * 默认值: 50
   */
  lowerThreshold: makeNumberProp(50),
  /**
   * 编程式滚动（scrollTo / scrollToIndex）默认是否使用过渡动画
   * 类型: boolean
   * 默认值: false
   */
  scrollWithAnimation: makeBooleanProp(false),
  /**
   * 是否显示滚动条
   * 类型: boolean
   * 默认值: true
   */
  showScrollbar: makeBooleanProp(true),
  /**
   * 是否开启边缘回弹效果
   * 类型: boolean
   * 默认值: true
   */
  bounces: makeBooleanProp(true),
  /**
   * 列表项复用类型标识（主要用于 uni-app x App 端原生 list-item 分类复用）
   * 类型: number | string | ((item: any, index: number) => number | string)
   * 默认值: 0
   */
  itemType: {
    type: [Number, String, Function] as PropType<VirtualListItemType>,
    default: 0
  },
  /**
   * 列表项外层包裹节点的自定义样式类
   * 类型: string
   * 默认值: ''
   */
  customItemClass: makeStringProp('')
}

/** VirtualList 组件 Props 类型 */
export type VirtualListProps = ExtractPropTypes<typeof virtualListProps>

/** VirtualList 组件对外暴露的实例方法 */
export interface VirtualListExpose {
  /** 滚动到指定像素位置（自动夹紧到合法范围），返回最终目标偏移量 */
  scrollTo: (offset: number, options?: VirtualListScrollOptions) => number
  /** 滚动到指定数据索引，支持 start / center / end / nearest 对齐，返回最终目标偏移量 */
  scrollToIndex: (index: number, options?: VirtualListScrollToIndexOptions) => number
  /** 快捷滚动到列表顶部 */
  scrollToTop: (options?: VirtualListScrollOptions) => number
  /** 快捷滚动到列表底部 */
  scrollToBottom: (options?: VirtualListScrollOptions) => number
  /** 获取当前滚动偏移量（px） */
  getScrollOffset: () => number
  /** 获取当前可视与渲染窗口快照 */
  getVisibleRange: () => VirtualListVisibleRange
  /** 重新测量容器视口高度并刷新窗口，返回解析后的视口高度（px） */
  resize: () => Promise<number>
}

/** VirtualList 组件实例类型 */
export type VirtualListInstance = ComponentPublicInstance<VirtualListProps, VirtualListExpose>
