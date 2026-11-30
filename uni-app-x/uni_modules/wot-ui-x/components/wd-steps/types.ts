import type { ComputedRef, ExtractPropTypes, InjectionKey, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'

/**
 * Steps 组件属性。active 保留旧版数值语义：不钳制到有效范围，
 * 负数可全部为 wait，超过末项可全部为 finished，非整数按数值比较。
 */
export const stepsProps = {
  ...baseProps,
  /**
   * 当前激活的步骤进度，以数字表示。
   * 类型: number
   * 默认值: 0
   */
  active: { type: Number, default: 0 },
  /**
   * 是否为垂直方向的步骤条。
   * 默认值: false
   */
  vertical: { type: Boolean, default: false },
  /**
   * 是否为点状步骤条样式。
   * 默认值: false
   */
  dot: { type: Boolean, default: false },
  /**
   * 步骤之间的间距；横向作用于宽度，纵向作用于高度。原类型为字符串并直接作为 CSS 值，不做数字化。
   * 默认值: ''
   */
  space: { type: String, default: '' },
  /**
   * 是否将步骤条水平居中显示，只对横向步骤条有效。
   * 默认值: false
   */
  alignCenter: { type: Boolean, default: false }
}

export type StepsProps = ExtractPropTypes<typeof stepsProps>

/**
 * 成员顺序状态：
 * - pending：注册或顺序查询尚未完成，依赖索引的序号、状态、宽度和连接线暂不提交；
 * - ready：当前注册成员都有可信位置；
 * - unavailable：App/Web 查询失败、缺失或重复锚点，索引已清除，不输出依赖索引的视觉结果。
 */
export type StepsOrderState = 'pending' | 'ready' | 'unavailable'

/** Steps 向子 Step 暴露的最小注册描述；id 只用于身份与锚点匹配，数值大小不代表位置。 */
export interface StepsEntry {
  id: string
}

/**
 * Steps 向子 Step 传递的配置、有效成员顺序和状态。
 * order 只包含本组注册成员的 id，且与状态、序号、宽度、最后一项连线使用同一份顺序。
 */
export interface StepsProvide {
  props: Readonly<StepsProps>
  order: ShallowRef<readonly string[]>
  orderState: ShallowRef<StepsOrderState>
  memberCount: ComputedRef<number>
}

export const STEPS_KEY: InjectionKey<ChildrenContext<StepsProvide, StepsEntry>> = Symbol('wd-steps-x')
