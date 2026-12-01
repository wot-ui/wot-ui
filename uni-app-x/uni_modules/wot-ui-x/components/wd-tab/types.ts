import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { BadgeProps } from '../wd-badge/types'
export const tabProps = {
  ...baseProps,
  /**
   * 唯一名称。
   * 默认值: 当前逻辑渲染索引
   */
  name: [String, Number],
  /**
   * 标签标题。
   * 默认值: 空字符串
   */
  title: { type: String, default: '' },
  /**
   * 禁止用户选中。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 首次选中后才创建内容，此后保留实例。
   * 默认值: true
   */
  lazy: { type: Boolean, default: true },
  /** 标题角标，透传给 Badge。 */
  badgeProps: Object as PropType<Partial<BadgeProps>>
}
export type TabProps = ExtractPropTypes<typeof tabProps>
