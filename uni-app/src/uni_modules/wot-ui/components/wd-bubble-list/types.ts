import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { AiEntityKeyOption } from '../../common/ai-contract'
import type { BubbleListItem } from './state'

export type { BubbleListFollowState, BubbleListItem } from './state'

export const bubbleListProps = {
  ...baseProps,
  items: { type: Array as PropType<readonly BubbleListItem[]>, default: () => [] },
  keyOption: { type: [String, Function] as PropType<AiEntityKeyOption<BubbleListItem>>, default: 'id' },
  sessionId: { type: [String, Number], default: '' },
  height: { type: [String, Number], default: '100%' },
  streaming: { type: Boolean, default: false },
  bottomThreshold: { type: Number, default: 16 },
  backToBottomText: { type: String, default: '回到底部' }
}

export type BubbleListProps = ExtractPropTypes<typeof bubbleListProps>
export type BubbleListExpose = { scrollToBottom: () => void; refreshLayout: () => void }
