import type { ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'

export const iconProps = {
  ...baseProps,
  /**
   * 内置图标名称或图片路径。
   * 默认值: ''
   */
  name: { type: String, default: '' },
  /**
   * 图标颜色。
   * 默认值: 继承主题 iconMain
   */
  color: String,
  /**
   * 图标字号或图片尺寸，数字按 px 处理。
   * 默认值: 继承主题 iconFontSize
   */
  size: [String, Number]
}
export type IconProps = ExtractPropTypes<typeof iconProps>
