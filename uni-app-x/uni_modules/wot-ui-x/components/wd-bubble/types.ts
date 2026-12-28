import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { AiMessageRole, AiMessageStatus } from '../../common/ai-contract'

export type BubbleRole = AiMessageRole
export type BubbleStatus = AiMessageStatus

export interface BubbleEventPayload {
  messageId?: string | number
  messageKey: string
  role: BubbleRole
  content: string
  status: BubbleStatus
}

export interface BubbleCopyPayload extends BubbleEventPayload {
  text: string
}

export interface BubbleSlotProps extends BubbleEventPayload {
  selectable: boolean
  allowLongpressMenu: boolean
}

export const bubbleProps = {
  ...baseProps,
  /**
   * 消息角色
   * 类型: 'user' | 'assistant' | 'system'
   * 默认值: 'assistant'
   */
  role: { type: String as PropType<BubbleRole>, default: 'assistant' },
  /**
   * 消息正文纯文本；默认插槽存在时优先渲染插槽
   * 类型: string
   * 默认值: ''
   */
  content: { type: String, default: '' },
  /**
   * 受控消息状态，组件不内部改写
   * 可选值: 'idle' | 'pending' | 'streaming' | 'done' | 'stopped' | 'error'
   * 默认值: 'done'
   */
  status: { type: String as PropType<BubbleStatus>, default: 'done' },
  /**
   * 稳定业务消息 ID，数值保留 0，字符串需非空
   * 类型: string | number
   * 默认值: undefined
   */
  messageId: {
    type: [String, Number] as PropType<string | number>,
    default: undefined
  },
  /**
   * 正文是否可选择；未传时按角色取默认（assistant 可选，其余不可选）
   * 类型: boolean
   * 默认值: undefined
   */
  selectable: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 是否展示复制操作并触发 copy 事件，不执行真实剪贴板写入
   * 类型: boolean
   * 默认值: false
   */
  copyable: { type: Boolean, default: false },
  /**
   * 是否展示重试操作并触发 retry 事件
   * 类型: boolean
   * 默认值: false
   */
  retryable: { type: Boolean, default: false },
  /**
   * 复制事件携带的文本；为空时回退到 content
   * 类型: string
   * 默认值: ''
   */
  copyText: { type: String, default: '' }
}

export type BubbleProps = ExtractPropTypes<typeof bubbleProps>
