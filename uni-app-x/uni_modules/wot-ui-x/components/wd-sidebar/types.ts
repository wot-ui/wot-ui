import type { ComputedRef, ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'

/** Sidebar 选中值，数字与数字字符串是不同的身份，比较一律使用 `===`。 */
export type SidebarValue = number | string

/** 旧版 beforeChange：同步返回真值或返回 Promise<boolean>，拒绝时不提交选中与事件。 */
export type SidebarBeforeChange = (value: SidebarValue) => boolean | Promise<boolean> | void

/** change 事件载荷。 */
export interface SidebarChangePayload {
  value: SidebarValue
  label: string
}

/**
 * 邻接圆角依赖的成员顺序状态：
 * - pending：注册或顺序查询尚未完成，不提交任何邻接样式；
 * - ready：当前注册成员都有可信位置；
 * - unavailable：App/Web 查询失败或不完整，索引已清除，只停用邻接样式，选中行为仍工作。
 */
export type SidebarOrderState = 'pending' | 'ready' | 'unavailable'

/**
 * 子项注册描述。字段用 getter 直接读取子项 props，不保存组件实例或私有字段；
 * 只有显式提供的数据与方法进入父子协作。
 */
export interface SidebarEntry {
  id: string
  readonly value: SidebarValue
  readonly label: string
  readonly disabled: boolean
}

/** Sidebar 向子项暴露的配置、有效成员顺序与变更入口。 */
export interface SidebarProvide {
  props: Readonly<SidebarProps>
  order: ShallowRef<readonly string[]>
  orderState: ShallowRef<SidebarOrderState>
  activeIndex: ComputedRef<number>
  memberCount: ComputedRef<number>
  setChange: (entryId: string, value: SidebarValue, label: string) => void
}

/** Sidebar 组件属性定义；modelValue 默认 0，beforeChange 运行时不补默认值。 */
export const sidebarProps = {
  ...baseProps,
  /**
   * 当前选中项的值。
   * 类型: number | string
   * 默认值: 0
   */
  modelValue: { type: [Number, String] as PropType<SidebarValue>, default: 0 },
  /**
   * 在改变前执行的函数；返回 false 或 reject 时不更新值、不发事件。
   * 类型: (value: number | string) => boolean | Promise<boolean> | void
   */
  beforeChange: Function as PropType<SidebarBeforeChange>
}

/** Sidebar 组件属性类型。 */
export type SidebarProps = ExtractPropTypes<typeof sidebarProps>

/** Sidebar 组件注入键。 */
export const sidebarKey: InjectionKey<ChildrenContext<SidebarProvide, SidebarEntry>> = Symbol('wd-sidebar-x')
