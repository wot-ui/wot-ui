import type { ComputedRef, ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'

/**
 * 格子内容排列方向。
 */
export type GridDirection = 'horizontal' | 'vertical'

/**
 * 顺序状态：
 * - pending：注册或查询尚未完成，依赖索引的布局先不生效；
 * - ready：当前注册成员都有可信位置；
 * - unavailable：App/Web 查询失败或不完整，索引已清除，依赖索引的布局停用。
 */
export type GridOrderState = 'pending' | 'ready' | 'unavailable'

/**
 * Grid 组件属性定义。column、gutter、hoverClass、iconSize 与旧版一致，运行时不补默认值。
 */
export const gridProps = {
  ...baseProps,
  /**
   * 是否开启格子点击反馈。
   * 默认值: false
   */
  clickable: { type: Boolean, default: false },
  /**
   * 是否将格子固定为正方形。
   * 默认值: false
   */
  square: { type: Boolean, default: false },
  /**
   * 列数；非 0 时按该值等分，否则按当前成员数等分。
   * 类型: number
   */
  column: Number,
  /**
   * 是否显示边框。
   * 默认值: false
   */
  border: { type: Boolean, default: false },
  /**
   * 格子内容背景颜色。
   * 默认值: ''
   */
  bgColor: { type: String, default: '' },
  /**
   * 格子之间的间距，单位 px；显式 0 设置根节点左内边距，未传不设置。
   * 类型: number
   */
  gutter: Number,
  /**
   * 自定义内容区域 hover-class；仅在 clickable 时生效。
   * 类型: string
   */
  hoverClass: String,
  /**
   * 是否将格子内容居中显示。
   * 默认值: true
   */
  center: { type: Boolean, default: true },
  /**
   * 格子内容排列的方向。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 'vertical'
   */
  direction: { type: String as PropType<GridDirection>, default: 'vertical' },
  /**
   * 是否调换图标和文本的位置。
   * 默认值: false
   */
  reverse: { type: Boolean, default: false },
  /**
   * 图标大小，默认单位为 px；缺省时使用 GridItem 图标令牌。
   * 类型: string
   */
  iconSize: String
}

/**
 * Grid 组件属性类型。
 */
export type GridProps = ExtractPropTypes<typeof gridProps>

/**
 * Grid 向子 GridItem 暴露的最小注册描述。
 */
export interface GridEntry {
  id: string
}

/**
 * Grid 向子 GridItem 传递的配置、成员数与顺序状态。
 */
export interface GridContext {
  props: Readonly<GridProps>
  order: ShallowRef<readonly string[]>
  orderState: ShallowRef<GridOrderState>
  effectiveColumn: ComputedRef<number>
  memberCount: ComputedRef<number>
}

/**
 * Grid 组件注入键。
 */
export const gridKey: InjectionKey<ChildrenContext<GridContext, GridEntry>> = Symbol('wd-grid-x')
