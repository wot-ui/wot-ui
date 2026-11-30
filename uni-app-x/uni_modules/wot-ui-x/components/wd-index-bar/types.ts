import type { ExtractPropTypes, InjectionKey } from 'vue'

/** 索引字符：旧版同时接受字符串与数字，身份按严格相等比较。 */
export type AnchorIndex = string | number

/** Anchor 自测的视口矩形；只提供几何需要的最小字段。 */
export interface IndexAnchorMeasure {
  top: number
  height: number
  width: number
}

/** 子项注册给父级的显式描述；父级只读这些函数，不保存组件实例或私有字段。 */
export interface IndexAnchorEntry {
  /** 稳定身份，一次生成；key 复用时保持。 */
  id: string
  /** 当前 index；允许父级重新渲染后变化。 */
  getIndex: () => AnchorIndex
  /** 由 Anchor 自身作用域测量，父级不跨组件查询子组件内部 id。 */
  measure: () => Promise<IndexAnchorMeasure | null>
}

/** 已排序并完成测量的锚点快照；offset 是滚动内容坐标，不是视口绝对 top。 */
export interface IndexBarAnchorSnapshot {
  id: string
  index: AnchorIndex
  /** 相对滚动内容顶部的坐标。 */
  offset: number
  height: number
  /** 内容位置上紧邻的下一个锚点坐标；没有则回落到内容高度。 */
  nextOffset: number
}

/**
 * 父级向子项共享的可变读数。
 * 沿用旧版 anchorState 的字段名，但内容是 x 的稳定身份、顺序与测量快照。
 */
export interface IndexBarAnchorState {
  /** 当前高亮索引值；重复 index 时只表示显示值。 */
  activeIndex: AnchorIndex | null
  /** 当前高亮锚点身份；点击/拖动定位以 identity 为准。 */
  activeId: string
  /** 侧栏手势进行中；用于显示中央提示并暂停滚动反选。 */
  touching: boolean
  /** 最近一次内部滚动位置。 */
  scrollTop: number
  /** 是否启用真实吸顶。 */
  sticky: boolean
  /** 按当前平台策略排序且测量完整的锚点；测量失效时为空，不回退旧快照。 */
  anchors: IndexBarAnchorSnapshot[]
  /** 滚动内容总高度，用于最后一个锚点的吸顶边界。 */
  contentHeight: number
}

/** 父级提供给锚点的显式上下文；不传递 Vue 实例、VNode 或 $ 私有字段。 */
export interface IndexBarProvide {
  props: Readonly<IndexBarProps>
  anchorState: IndexBarAnchorState
  registerAnchor: (entry: IndexAnchorEntry) => () => void
  /** 请求重新测量；布局、显隐或成员变化后调用。 */
  requestMeasure: () => void
  /** 按稳定身份滚动；测量未就绪时挂起并在完成后执行。 */
  scrollToAnchor: (id: string) => void
}

/** 保留旧版拼写，避免旧公开类型入口的消费方改名。 */
export type InderBarProvide = IndexBarProvide

/** 旧版公开注入键名保留；值是 x 的显式上下文，不暴露组件实例。 */
export const indexBarInjectionKey: InjectionKey<IndexBarProvide> = Symbol('wd-index-bar')

export const indexBarProps = {
  /**
   * 索引是否吸顶。
   * 默认值: false
   */
  sticky: { type: Boolean, default: false }
}

export type IndexBarProps = ExtractPropTypes<typeof indexBarProps>
