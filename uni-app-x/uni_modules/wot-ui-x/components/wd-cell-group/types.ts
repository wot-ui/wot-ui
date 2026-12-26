import type { ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'
import type { CellLayout, CellSize, CellValueAlign } from '../wd-cell/types'

/** CellGroup 向子 Cell 暴露的最小注册描述。 */
export interface CellGroupEntry {
  id: string
}

/** CellGroup 向子 Cell 传递的分组配置与当前顺序。 */
export interface CellGroupContext {
  props: Readonly<CellGroupProps>
  order: ShallowRef<string[]>
}

export const cellGroupKey: InjectionKey<ChildrenContext<CellGroupContext, CellGroupEntry>> = Symbol('wd-cell-group-x')

export const cellGroupProps = {
  ...baseProps,
  /**
   * 分组标题。
   * 类型: string
   */
  title: String,
  /**
   * 分组右侧内容。
   * 类型: string
   */
  value: String,
  /**
   * 分组背景色，未传或为空字符串时沿用主题背景。
   * 类型: string
   */
  bgColor: String,
  /**
   * 是否展示外边框，并让子 Cell 继承内边框。
   * 默认值: false
   */
  border: { type: Boolean, default: false },
  /**
   * 是否展示为圆角卡片风格。
   * 默认值: false
   */
  insert: { type: Boolean, default: false },
  /**
   * 是否使内容垂直居中，子 Cell 可显式覆盖。
   * 默认值: false
   */
  center: { type: Boolean, default: false },
  /**
   * 单元格尺寸，子 Cell 可显式覆盖。
   * 可选值: 'large'
   */
  size: String as PropType<CellSize>,
  /**
   * 左侧标题宽度，子 Cell 可显式覆盖；显式 0 会保留。
   * 类型: string | number
   */
  titleWidth: [String, Number] as PropType<string | number>,
  /**
   * 单元格布局方式，子 Cell 可显式覆盖。
   * 可选值: 'horizontal' | 'vertical'
   */
  layout: String as PropType<CellLayout>,
  /**
   * 右侧内容对齐方式，子 Cell 可显式覆盖。
   * 可选值: 'left' | 'right' | 'center'
   */
  valueAlign: String as PropType<CellValueAlign>
}

export type CellGroupProps = ExtractPropTypes<typeof cellGroupProps>
