import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 展开前钩子：返回 false 或拒绝的 Promise 都会阻止用户展开。 */
export type CollapseItemBeforeExpand = (name: string) => boolean | Promise<boolean>

export const collapseItemProps = {
  ...baseProps,
  /**
   * 折叠内容容器的自定义样式类。
   * 类型: string
   * 默认值: ''
   */
  customBodyClass: { type: String, default: '' },
  /**
   * 折叠内容容器的自定义样式。
   * 类型: string
   * 默认值: ''
   */
  customBodyStyle: { type: String, default: '' },
  /**
   * 标题文字，可通过 title 插槽自定义内容。
   * 类型: string
   * 默认值: ''
   */
  title: { type: String, default: '' },
  /**
   * 是否禁用。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 唯一标识符，必填。
   * 类型: string
   */
  name: { type: String, required: true as const },
  /**
   * 展开前钩子；返回 false 或拒绝的 Promise 阻止展开。拼写沿用旧版 beforeExpend。
   * 类型: function
   */
  beforeExpend: Function as PropType<CollapseItemBeforeExpand>,
  /**
   * 是否显示上边框。
   * 默认值: true
   */
  border: { type: Boolean, default: true }
}

export type CollapseItemProps = ExtractPropTypes<typeof collapseItemProps>

export type CollapseItemExpose = {
  /** 获取当前显示的展开状态。 */
  getExpanded: () => boolean
  /** 按当前绑定值重新同步展开状态；useBeforeExpand 控制是否再执行展开前钩子。 */
  updateExpand: (useBeforeExpand?: boolean) => Promise<void>
}

export type CollapseItemInstance = ComponentPublicInstance<CollapseItemProps, CollapseItemExpose>
