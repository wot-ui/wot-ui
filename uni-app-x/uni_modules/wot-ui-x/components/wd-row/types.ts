import type { ComputedRef, ExtractPropTypes, InjectionKey, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 主轴对齐方式。
 * 可选值: 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly'
 */
export type RowJustify = 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly'

/**
 * 交叉轴对齐方式。
 * 可选值: 'top' | 'middle' | 'bottom'
 */
export type RowAlign = 'top' | 'middle' | 'bottom'

/**
 * Row 向最近 Col 暴露的最小布局上下文。
 * 只传递 gutter，不包含成员集合、索引或渲染顺序。
 */
export interface RowContext {
  gutter: ComputedRef<number>
}

/** Row/Col 父子上下文的注入键。 */
export const rowKey: InjectionKey<RowContext> = Symbol('wd-row-x')

export const rowProps = {
  ...baseProps,
  /**
   * 列元素之间的间距，单位为 px。
   * 类型: number
   * 默认值: 0
   */
  gutter: { type: Number, default: 0 },
  /**
   * 主轴对齐方式。
   * 类型: RowJustify
   * 默认值: 'start'
   */
  justify: { type: String as PropType<RowJustify>, default: 'start' },
  /**
   * 交叉轴对齐方式。
   * 类型: RowAlign
   * 默认值: 'top'
   */
  align: { type: String as PropType<RowAlign>, default: 'top' }
}

export type RowProps = ExtractPropTypes<typeof rowProps>
