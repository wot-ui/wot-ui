import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

export const emptyProps = {
  ...baseProps,
  /**
   * 缺省图片类型，支持传入图片路径；含 `/` 的路径由 x Icon 按图片渲染。
   * 默认值: 'empty'
   */
  icon: { type: String, default: 'empty' },
  /**
   * 图片/图标尺寸，数字按 px 处理；数字 0 回退默认尺寸，字符串 '0' 表示 0px。
   * 默认值: 98px
   */
  iconSize: { type: [String, Number] as PropType<string | number>, default: undefined },
  /**
   * 提示文案，为空时不渲染文本节点。
   * 默认值: ''
   */
  tip: { type: String, default: '' }
}
export type EmptyProps = ExtractPropTypes<typeof emptyProps>
