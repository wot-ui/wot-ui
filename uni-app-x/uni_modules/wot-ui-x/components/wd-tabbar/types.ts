import type { ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'

/** Tabbar 选中值；数字 0 与字符串 '0' 是不同的身份，比较一律使用 `===`。 */
export type TabbarValue = number | string

/** 标签栏形状。 */
export type TabbarShape = 'default' | 'round'

/** 旧版 beforeChange：同步返回真值或返回 Promise<boolean>，拒绝时不提交选中与事件。 */
export type TabbarBeforeChange = (value: TabbarValue) => boolean | Promise<boolean> | void

/** change 事件载荷，字段与旧版一致。 */
export interface TabbarChangePayload {
  value: TabbarValue
}

/**
 * 无名子项依赖的成员顺序状态：
 * - pending：注册或顺序查询尚未完成，无名子项暂不判定选中；
 * - ready：当前注册成员都有可信位置；
 * - unavailable：App/Web 查询失败或不完整，明确不可用，不回退到注册顺序。
 */
export type TabbarOrderState = 'pending' | 'ready' | 'unavailable'

/**
 * 子项注册描述。name 用 getter 直接读取子项 props，显式的 0 与 '' 都会保留；
 * 只有 undefined 才表示“没有 name”，此时索引由父级的平台顺序给出。
 */
export interface TabbarEntry {
  id: string
  readonly name: TabbarValue | undefined
}

/** Tabbar 向子项暴露的配置、有效顺序和切换入口。 */
export interface TabbarProvide {
  props: Readonly<TabbarProps>
  order: ShallowRef<readonly string[]>
  orderState: ShallowRef<TabbarOrderState>
  setChange: (entryId: string) => void
}

/** Tabbar 组件属性定义；modelValue 默认 0，beforeChange 运行时不补默认值。 */
export const tabbarProps = {
  ...baseProps,
  /**
   * 选中标签的索引值或者名称。
   * 类型: number | string
   * 默认值: 0
   */
  modelValue: { type: [Number, String] as PropType<TabbarValue>, default: 0 },
  /**
   * 是否固定在底部。
   * 默认值: false
   */
  fixed: { type: Boolean, default: false },
  /**
   * 是否显示顶部边框；与旧版一致，只在 default 形状下绘制。
   * 默认值: false
   */
  bordered: { type: Boolean, default: false },
  /**
   * 是否设置底部安全距离（iPhone X 类型的机型）。
   * 默认值: false
   */
  safeAreaInsetBottom: { type: Boolean, default: false },
  /**
   * 标签栏的形状。
   * 可选值: 'default' | 'round'
   * 默认值: 'default'
   */
  shape: { type: String as PropType<TabbarShape>, default: 'default' },
  /**
   * 激活标签的颜色。
   * 类型: string
   * 默认值: undefined
   */
  activeColor: String,
  /**
   * 未激活标签的颜色。
   * 类型: string
   * 默认值: undefined
   */
  inactiveColor: String,
  /**
   * 固定在底部时，是否在标签位置生成一个等高的占位元素。
   * 默认值: false
   */
  placeholder: { type: Boolean, default: false },
  /**
   * 自定义组件的层级。
   * 默认值: 主题层级（默认 10）；显式传入优先
   */
  zIndex: { type: Number, default: undefined },
  /**
   * 切换前的回调函数，返回 false 可阻止切换，支持返回 Promise。
   * 类型: (value: number | string) => boolean | Promise<boolean> | void
   */
  beforeChange: Function as PropType<TabbarBeforeChange>
}

/** Tabbar 组件属性类型。 */
export type TabbarProps = ExtractPropTypes<typeof tabbarProps>

/** Tabbar 组件注入键。 */
export const tabbarKey: InjectionKey<ChildrenContext<TabbarProvide, TabbarEntry>> = Symbol('wd-tabbar-x')
