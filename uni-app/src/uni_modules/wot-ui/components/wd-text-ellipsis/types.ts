import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps, makeNumberProp, makeStringProp } from '../../common/props'

export const textEllipsisProps = {
  ...baseProps,
  /**
   * 文本内容，仅支持纯文本字符串
   * 类型: string
   * 默认值: ''
   */
  content: makeStringProp(''),
  /**
   * 收起时最多展示的行数，小于 1 或非数字时按 1 行处理，小数向下取整
   * 类型: number
   * 默认值: 1
   */
  rows: makeNumberProp(1),
  /**
   * 展开操作文案；不传时使用国际化文案，传入空字符串时不显示展开操作
   * 类型: string
   * 默认值: undefined
   */
  expandText: {
    type: String as PropType<string | undefined>,
    default: void 0
  },
  /**
   * 收起操作文案；不传时使用国际化文案，传入空字符串时展开后不显示收起操作
   * 类型: string
   * 默认值: undefined
   */
  collapseText: {
    type: String as PropType<string | undefined>,
    default: void 0
  },
  /**
   * 是否展开，配合 v-model:expanded 使用；传入布尔值时为受控模式，不传时由组件内部维护
   * 类型: boolean
   * 默认值: undefined
   */
  expanded: {
    type: Boolean as PropType<boolean | undefined>,
    default: void 0
  }
}

export type TextEllipsisProps = ExtractPropTypes<typeof textEllipsisProps>

/** toggle 事件参数 */
export interface TextEllipsisToggleEvent {
  /** 请求切换到的展开状态 */
  expanded: boolean
}

/** 组件暴露的方法 */
export type TextEllipsisExpose = {
  /** 切换展开状态；不传参数时取反，状态未变化时不触发事件 */
  toggle: (expanded?: boolean) => void
  /** 重新测量容器宽度并计算省略位置，最新一次测量结束或组件卸载后 resolve；中途被新的测量取代时等待新的测量 */
  measure: () => Promise<void>
}

export type TextEllipsisInstance = ComponentPublicInstance<TextEllipsisExpose, TextEllipsisProps>
