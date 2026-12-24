import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 列表项基础数据结构
 */
export type SortableItem = Record<string, any>

/**
 * 唯一标识提取器（支持字段名或自定义函数）
 */
export type SortableItemKey<T extends SortableItem = SortableItem> = string | ((item: T, index: number) => string | number)

/**
 * 内部规范化后的列表项条目
 */
export interface SortableEntry<T extends SortableItem = SortableItem> {
  /** 原始数据项引用 */
  item: T
  /** 数据在原数组中的下标 */
  index: number
  /** 对外透出的稳定 key */
  rawKey: string | number
  /** 内部用于 v-for 的去重渲染 key */
  renderKey: string
}

/**
 * 拖拽取消原因
 */
export type SortableCancelReason = 'touchcancel' | 'disabled' | 'external-update' | 'manual' | 'multitouch' | 'escape' | 'unmount'

/**
 * 拖拽开始事件参数
 */
export interface SortableDragStartPayload<T extends SortableItem = SortableItem> {
  /** 起始下标 */
  index: number
  /** 当前拖拽项 */
  item: T
  /** 当前拖拽项稳定 key */
  key: string | number
}

/**
 * 拖拽移动事件参数
 */
export interface SortableDragMovePayload<T extends SortableItem = SortableItem> {
  /** 起始下标 */
  oldIndex: number
  /** 当前目标下标 */
  newIndex: number
  /** 相对容器顶部的实时纵向位移（px） */
  offsetY: number
  /** 当前拖拽项 */
  item: T
  /** 当前拖拽项稳定 key */
  key: string | number
}

/**
 * 拖拽结束事件参数
 */
export interface SortableDragEndPayload<T extends SortableItem = SortableItem> {
  /** 起始下标 */
  oldIndex: number
  /** 结束下标 */
  newIndex: number
  /** 顺序是否实际发生变化 */
  changed: boolean
  /** 本次拖拽是否被取消或外部中断 */
  canceled: boolean
  /** 当前拖拽项 */
  item: T
  /** 当前拖拽项稳定 key */
  key: string | number
}

/**
 * 排序变更事件参数（仅在排序完成且顺序实际变化时触发）
 */
export interface SortableChangePayload<T extends SortableItem = SortableItem> {
  /** 排序后的新数组（不原地修改原数组） */
  list: T[]
  /** 起始下标 */
  oldIndex: number
  /** 目标下标 */
  newIndex: number
  /** 被移动的数据项 */
  item: T
  /** 被移动项稳定 key */
  key: string | number
}

/**
 * 拖拽取消事件参数
 */
export interface SortableCancelPayload<T extends SortableItem = SortableItem> {
  /** 取消原因 */
  reason: SortableCancelReason
  /** 取消前的起始下标 */
  index: number
  /** 被取消的拖拽项 */
  item: T
  /** 被取消项稳定 key */
  key: string | number
}

/**
 * 列表项点击事件参数
 */
export interface SortableItemClickPayload<T extends SortableItem = SortableItem> {
  /** 点击的数据项 */
  item: T
  /** 当前下标 */
  index: number
  /** 当前项稳定 key */
  key: string | number
}

export const sortableProps = {
  ...baseProps,
  /**
   * 外部受控数据列表（组件不会原地修改该数组）
   * 类型: SortableItem[]
   * 默认值: []
   */
  modelValue: {
    type: Array as PropType<SortableItem[]>,
    default: () => []
  },
  /**
   * 列表项稳定唯一标识字段名或提取函数
   * 类型: string | ((item: SortableItem, index: number) => string | number)
   * 默认值: 'id'
   */
  itemKey: {
    type: [String, Function] as PropType<SortableItemKey>,
    default: 'id'
  },
  /**
   * 固定列表项高度（单位 px）
   * 类型: number
   * 默认值: 56
   */
  itemHeight: {
    type: Number,
    default: 56
  },
  /**
   * 列表项纵向间距（单位 px）
   * 类型: number
   * 默认值: 0
   */
  gap: {
    type: Number,
    default: 0
  },
  /**
   * 是否仅通过拖拽手柄触发排序
   * 类型: boolean
   * 默认值: false
   */
  handle: {
    type: Boolean,
    default: false
  },
  /**
   * 是否需要长按后才进入拖拽态
   * 类型: boolean
   * 默认值: false
   */
  longpress: {
    type: Boolean,
    default: false
  },
  /**
   * 长按触发延迟（单位 ms，仅 longpress 为 true 时生效）
   * 类型: number
   * 默认值: 300
   */
  longpressDelay: {
    type: Number,
    default: 300
  },
  /**
   * 是否禁用拖拽排序
   * 类型: boolean
   * 默认值: false
   */
  disabled: {
    type: Boolean,
    default: false
  },
  /**
   * 让位过渡动画时长（单位 ms，0 表示关闭动画）
   * 类型: number
   * 默认值: 200
   */
  animationDuration: {
    type: Number,
    default: 200
  },
  /**
   * 拖拽中悬浮项的层级
   * 类型: number
   * 默认值: 10
   */
  zIndex: {
    type: Number,
    default: 10
  },
  /**
   * 进入拖拽态时是否触发短震动反馈
   * 类型: boolean
   * 默认值: false
   */
  vibrate: {
    type: Boolean,
    default: false
  }
}

export type SortableProps = ExtractPropTypes<typeof sortableProps>

export type SortableExpose = {
  /** 主动取消当前进行中的拖拽并恢复原位 */
  cancel: () => void
}

export type SortableInstance = ComponentPublicInstance<SortableProps, SortableExpose>
