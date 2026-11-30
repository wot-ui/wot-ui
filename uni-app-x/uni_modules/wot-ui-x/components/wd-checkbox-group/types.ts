import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'
import type { CheckboxDirection, CheckboxEntry, CheckboxPlacement, CheckboxProvide, CheckboxType, CheckboxValue } from '../wd-checkbox/types'

/**
 * toggleAll 入参：布尔值等价 `{ checked }`；
 * 对象形式支持 checked 与 skipDisabled，undefined 表示反转当前状态。
 */
export type CheckboxGroupToggleAllOptions =
  | boolean
  | {
      checked?: boolean
      skipDisabled?: boolean
    }

export const checkboxGroupProps = {
  ...baseProps,
  /**
   * 选中值集合，按严格身份（indexOf/includes）匹配子项 name；组件不回写调用者数组。
   * 类型: Array<string | number | boolean>
   * 默认值: []
   */
  modelValue: {
    type: Array as PropType<CheckboxValue[]>,
    default: () => []
  },
  /**
   * 子项勾选形状，子项自己的 type 优先。
   * 可选值: 'circle' | 'square' | 'button' | 'dot'
   * 默认值: 'circle'
   */
  type: { type: String as PropType<CheckboxType>, default: 'circle' },
  /**
   * 选中颜色，子项自己的 checkedColor 优先。
   * 类型: string
   */
  checkedColor: String,
  /**
   * 未选中图标颜色，子项自己的 uncheckedColor 优先。
   * 类型: string
   */
  uncheckedColor: String,
  /**
   * 是否禁用；子项显式 disabled=false 会覆盖。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 是否只读；子项显式 readonly=false 会覆盖。
   * 默认值: false
   */
  readonly: { type: Boolean, default: false },
  /**
   * 最少选中数量；0 表示不限制。只通过子项自动禁用阻止点击，toggleAll 不检查。
   * 默认值: 0
   */
  min: { type: Number, default: 0 },
  /**
   * 最多选中数量；0 表示无限。只阻止点击新增，移除不受限，toggleAll 不检查。
   * 默认值: 0
   */
  max: { type: Number, default: 0 },
  /**
   * 尺寸；旧版声明但子项未消费，本轮保持同一真实行为。
   * 可选值: 'large'
   */
  size: String,
  /**
   * 子项文本位置，子项自己的 placement 优先。
   * 可选值: 'left' | 'right'
   * 默认值: 'left'
   */
  placement: { type: String as PropType<CheckboxPlacement>, default: 'left' },
  /**
   * 子项排列方向，子项自己的 direction 优先。
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 'vertical'
   */
  direction: { type: String as PropType<CheckboxDirection>, default: 'vertical' }
}

/** CheckboxGroup 组件属性类型。 */
export type CheckboxGroupProps = ExtractPropTypes<typeof checkboxGroupProps>

/** CheckboxGroup 暴露的方法；只做程序化整组切换，不伪装成点击路径。 */
export type CheckboxGroupExpose = {
  /** 切换全部子项：无参反转，布尔值选中/取消，对象支持 checked 与 skipDisabled。 */
  toggleAll: (options?: CheckboxGroupToggleAllOptions) => void
}

/** 子项注册集合的注入上下文；顺序状态随组件内部更新。 */
export type CheckboxGroupContext = ChildrenContext<CheckboxProvide, CheckboxEntry>

/** Demo 等调用方持有的组实例最小形态（与 defineExpose 一致）。 */
export interface CheckboxGroupInstance {
  toggleAll: (options?: CheckboxGroupToggleAllOptions) => void
}
