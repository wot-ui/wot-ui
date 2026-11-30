import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { AnchorIndex } from '../wd-index-bar/types'

export const indexAnchorProps = {
  ...baseProps,
  /**
   * 索引字符，必填；字符串与数字按严格身份区分。
   * 类型: string | number
   */
  index: { type: [String, Number] as PropType<AnchorIndex>, required: true }
}

export type IndexAnchorProps = ExtractPropTypes<typeof indexAnchorProps>
