import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 步骤状态类型
 * 可选值: 'finished' | 'process' | 'error' | 'wait'
 */
export type StepStatus = 'finished' | 'process' | 'error' | 'wait'

/** Step 组件属性。status/title/description/icon 与旧版一致，运行时均无默认值。 */
export const stepProps = {
  ...baseProps,
  /**
   * 步骤标题；为空时按当前状态使用默认中文文案。
   * 类型: string
   */
  title: String,
  /**
   * 步骤描述。
   * 类型: string
   */
  description: String,
  /**
   * 步骤图标；父级 dot 为 true 时不生效。
   * 类型: string
   */
  icon: String,
  /**
   * 步骤状态；为非空值时显式覆盖由父级 active 与位置推导的状态。
   * 类型: StepStatus
   * 可选值: 'finished' | 'process' | 'error' | 'wait'
   */
  status: String as PropType<StepStatus>
}

export type StepProps = ExtractPropTypes<typeof stepProps>
