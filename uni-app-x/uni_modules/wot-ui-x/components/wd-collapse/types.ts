import type { ComponentPublicInstance, ComputedRef, ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'

/** 折叠面板绑定值：普通模式为 string[]，手风琴为 string，查看更多为 boolean。 */
export type CollapseValue = string | string[] | boolean

/** toggleAll 参数：布尔表示全部展开/收起，对象可指定展开值与是否跳过禁用项。 */
export type CollapseToggleAllOptions = boolean | { expanded?: boolean; skipDisabled?: boolean }

/** 子项注册给父级的显式描述；父级只读这些方法，不读取组件实例或私有 exposed 字段。 */
export interface CollapseItemEntry {
  id: string
  /** 当前 name；允许随父级重渲染变化。 */
  getName: () => string
  isDisabled: () => boolean
  getExpanded: () => boolean
}

/** 父级向子项传递的只读配置、绑定值与局部顺序快照。 */
export interface CollapseProvide {
  props: Readonly<CollapseProps>
  currentValue: ComputedRef<CollapseValue>
  order: ShallowRef<string[]>
  toggle: (name: string, expanded: boolean) => void
}

export const collapseKey: InjectionKey<ChildrenContext<CollapseProvide, CollapseItemEntry>> = Symbol('wd-collapse-x')

export const collapseProps = {
  ...baseProps,
  /**
   * 查看更多模式下 more 插槽的外部样式类。
   * 类型: string
   * 默认值: ''
   */
  customMoreSlotClass: { type: String, default: '' },
  /**
   * 绑定值。普通模式为 string[]，手风琴为 string，查看更多为 boolean；
   * 不传（undefined）时按非受控处理。
   * 类型: string | string[] | boolean
   */
  modelValue: { type: [String, Array, Boolean] as PropType<CollapseValue>, default: undefined },
  /**
   * 是否开启手风琴模式。
   * 默认值: false
   */
  accordion: { type: Boolean, default: false },
  /**
   * 是否开启查看更多模式。
   * 默认值: false
   */
  viewmore: { type: Boolean, default: false },
  /**
   * 查看更多模式下是否使用 more 插槽。
   * 默认值: false
   */
  useMoreSlot: { type: Boolean, default: false },
  /**
   * 查看更多模式下收起状态的显示行数，必须大于 0。
   * 默认值: 2
   */
  lineNum: { type: Number, default: 2 }
}

export type CollapseProps = ExtractPropTypes<typeof collapseProps>

export type CollapseExpose = {
  /**
   * 切换全部面板展开状态；传 true 全部展开、false 全部收起、不传全部反转。
   * 手风琴模式为空操作；skipDisabled 保留禁用项的当前状态。
   */
  toggleAll: (options?: CollapseToggleAllOptions) => void
}

export type CollapseInstance = ComponentPublicInstance<CollapseProps, CollapseExpose>
