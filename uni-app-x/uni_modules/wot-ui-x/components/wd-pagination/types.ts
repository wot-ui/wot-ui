import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { ButtonVariant } from '../wd-button/types'

/** 页码变化载荷：与 update:modelValue 分开派发，保持旧版字段名。 */
export interface PaginationChangePayload {
  value: number
}

/** 四个作用域插槽共用的参数，四个参数始终同时提供。 */
export interface PaginationSlotScope {
  modelValue: number
  totalPageNum: number
  total: number
  pageSize: number
}

export const paginationProps = {
  ...baseProps,
  /**
   * 当前页。
   * 类型: number
   * 默认值: 必填
   */
  modelValue: { type: Number, required: true as const },
  /**
   * 总页数；total 为有限正数时由 total/pageSize 计算覆盖。
   * 类型: number
   * 默认值: 1
   */
  totalPage: { type: Number, default: 1 },
  /**
   * 总条数。
   * 类型: number
   * 默认值: 0
   */
  total: { type: Number, default: 0 },
  /**
   * 每页条数；非有限或 <= 0 时总页数为 0。
   * 类型: number
   * 默认值: 10
   */
  pageSize: { type: Number, default: 10 },
  /**
   * 是否用左右图标代替翻页文案。
   * 类型: boolean
   * 默认值: false
   */
  showIcon: { type: Boolean, default: false },
  /**
   * 是否展示底部文字提示。
   * 类型: boolean
   * 默认值: false
   */
  showMessage: { type: Boolean, default: false },
  /**
   * 翻页按钮的 variant，透传 wd-button。
   * 类型: ButtonVariant
   * 可选值: 'base' | 'plain' | 'dashed' | 'soft' | 'subtle' | 'text'
   * 默认值: 'text'
   */
  buttonVariant: { type: String as PropType<ButtonVariant>, default: 'text' },
  /**
   * 上一页文案；空字符串回退“上一页”。
   * 类型: string
   */
  prevText: String,
  /**
   * 下一页文案；空字符串回退“下一页”。
   * 类型: string
   */
  nextText: String,
  /**
   * 总页数恰好为 1 时是否隐藏；0 页不隐藏。
   * 类型: boolean
   * 默认值: false
   */
  hideIfOnePage: { type: Boolean, default: false }
}

export type PaginationProps = ExtractPropTypes<typeof paginationProps>
