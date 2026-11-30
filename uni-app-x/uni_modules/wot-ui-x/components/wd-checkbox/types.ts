import type { ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'
import type { CheckboxGroupProps } from '../wd-checkbox-group/types'

/**
 * Checkbox 值类型：数字、字符串、布尔三种身份互不相等，比较一律使用 `===` / `indexOf`。
 * 旧版从 wd-radio/types 复用联合类型；本轮并行迁移 Radio，故在自有目录定义结构等价的联合类型。
 */
export type CheckboxValue = string | number | boolean

/** 勾选形状。 */
export type CheckboxType = 'circle' | 'square' | 'button' | 'dot'

/** 文本相对图标的位置。 */
export type CheckboxPlacement = 'left' | 'right'

/** 组内排列方向。 */
export type CheckboxDirection = 'horizontal' | 'vertical'

/**
 * Checkbox 属性定义。
 *
 * size / maxWidth 与旧版一致：旧源码只声明、模板与样式从未消费，本轮同样只保留属性本身，
 * 不额外发明尺寸或截断行为（旧 Demo「大尺寸」因此与普通尺寸一致），差异见 01-handoff.md。
 */
export const checkboxProps = {
  ...baseProps,
  /**
   * 独立使用时的绑定值，与 trueValue 严格相等时选中；组内使用时以 wd-checkbox-group 的 modelValue 为准。
   * 类型: string | number | boolean
   * 默认值: false
   */
  modelValue: {
    type: [String, Number, Boolean] as PropType<CheckboxValue>,
    default: false
  },
  /**
   * 组内身份，组按 name 的严格身份写入/移除 modelValue；0、false 都是合法 name。
   * 类型: string | number | boolean
   * 默认值: ''
   */
  name: {
    type: [String, Number, Boolean] as PropType<CheckboxValue>,
    default: ''
  },
  /**
   * 勾选形状，留空时继承 wd-checkbox-group 的 type，最终回退 circle。
   * 可选值: 'circle' | 'square' | 'button' | 'dot'
   * 默认值: 继承自 wd-checkbox-group
   */
  type: String as PropType<CheckboxType>,
  /**
   * 选中颜色，留空时继承 wd-checkbox-group；button 形状只按主题选中色绘制角标（沿用旧版）。
   * 类型: string
   */
  checkedColor: String,
  /**
   * 未选中图标颜色，留空时继承 wd-checkbox-group。
   * 类型: string
   */
  uncheckedColor: String,
  /**
   * 是否禁用；null 表示继承。显式 false 会绕过组 disabled 与组 min/max 的自动禁用（旧版真实边界）。
   * 类型: boolean | null
   * 默认值: null
   */
  disabled: {
    type: [Boolean, null] as PropType<boolean | null>,
    default: null
  },
  /**
   * 半选状态；非 button 形状优先显示 minus-circle-fill 并使用选中色，button 形状不进入半选图标分支。
   * 默认值: false
   */
  indeterminate: { type: Boolean, default: false },
  /**
   * 是否只读；null 表示继承，显式 false 会覆盖组只读。
   * 类型: boolean | null
   * 默认值: null
   */
  readonly: {
    type: [Boolean, null] as PropType<boolean | null>,
    default: null
  },
  /**
   * 独立使用时选中对应的值。
   * 类型: string | number | boolean
   * 默认值: true
   */
  trueValue: {
    type: [String, Number, Boolean] as PropType<CheckboxValue>,
    default: true
  },
  /**
   * 独立使用时取消选中对应的值。
   * 类型: string | number | boolean
   * 默认值: false
   */
  falseValue: {
    type: [String, Number, Boolean] as PropType<CheckboxValue>,
    default: false
  },
  /**
   * 尺寸；旧版声明但未消费，本轮保持同一真实行为。
   * 可选值: 'large'
   */
  size: String,
  /**
   * 文本最大宽度；旧版声明但未消费，本轮保持同一真实行为。
   * 类型: string
   */
  maxWidth: String,
  /**
   * 文本相对图标的位置，留空时继承 wd-checkbox-group，最终回退 left。
   * 可选值: 'left' | 'right'
   * 默认值: 继承自 wd-checkbox-group
   */
  placement: String as PropType<CheckboxPlacement>,
  /**
   * 排列方向，留空时继承 wd-checkbox-group，最终回退 vertical。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 继承自 wd-checkbox-group
   */
  direction: String as PropType<CheckboxDirection>,
  /**
   * 默认插槽文本的外部类名。
   * 类型: string
   */
  customLabelClass: String
}

/** Checkbox 组件属性类型。 */
export type CheckboxProps = ExtractPropTypes<typeof checkboxProps>

/** Checkbox 对外暴露的方法；只遵守自身派生的禁用/只读状态。 */
export type CheckboxExpose = {
  /** 切换当前勾选状态；禁用或只读时不做任何事。 */
  toggle: () => void
}

/**
 * 子项注册描述：只提供身份与 getter，不保存组件实例或私有字段。
 * disabled 读取旧版 raw props.disabled（仅 true 视为真），供 toggleAll 的 skipDisabled 使用。
 */
export interface CheckboxEntry {
  id: string
  readonly name: CheckboxValue
  readonly disabled: boolean
}

/**
 * 组内顺序状态：
 * - pending：注册或顺序查询尚未完成；
 * - ready：当前注册成员都有可信位置（微信的注册顺序基线也标记为 ready）；
 * - unavailable：App/Web 查询失败或不完整，toggleAll 明确回退注册顺序并告警。
 */
export type CheckboxOrderState = 'pending' | 'ready' | 'unavailable'

/** 组向子项暴露的配置、顺序与必要方法。 */
export interface CheckboxProvide {
  props: Readonly<CheckboxGroupProps>
  order: ShallowRef<readonly string[]>
  orderState: ShallowRef<CheckboxOrderState>
  isSelected: (value: CheckboxValue) => boolean
  changeSelectState: (value: CheckboxValue) => void
  isLastChild: (id: string) => boolean
  checkDuplicateName: (id: string, name: CheckboxValue) => void
}

/** Checkbox 与 CheckboxGroup 之间的注入键。 */
export const checkboxKey: InjectionKey<ChildrenContext<CheckboxProvide, CheckboxEntry>> = Symbol('wd-checkbox-x')
