import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 卡片类型：普通卡片或通栏矩形卡片。 */
export type CardType = 'rectangle'

export const cardProps = {
  ...baseProps,
  /**
   * 卡片标题；title 插槽存在时优先渲染插槽。
   * 类型: string
   */
  title: String,
  /**
   * 卡片类型，rectangle 为通栏矩形卡片。
   * 可选值: 'rectangle'
   */
  type: String as PropType<CardType>,
  /**
   * 标题区域自定义样式类。
   * 默认值: ''
   */
  customTitleClass: { type: String, default: '' },
  /**
   * 内容区域自定义样式类（对应默认插槽容器，旧库没有名为 content 的插槽）。
   * 默认值: ''
   */
  customContentClass: { type: String, default: '' },
  /**
   * 底部区域自定义样式类。
   * 默认值: ''
   */
  customFooterClass: { type: String, default: '' }
}

export type CardProps = ExtractPropTypes<typeof cardProps>
