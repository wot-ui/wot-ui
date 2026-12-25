import type { ExtractPropTypes, PropType } from 'vue'
import type { AiAttachmentCapabilities } from '../../common/ai-contract'
import { baseProps } from '../../common/props'

export interface SenderSubmitEvent {
  value: string
}

export interface SenderStopEvent {
  value: string
}

export interface SenderAttachmentEvent {
  capabilities: AiAttachmentCapabilities
}

export interface SenderVoiceEvent {
  intent: 'voice'
}

export interface SenderSlotProps {
  disabled: boolean
  loading: boolean
  readonly: boolean
}

export const senderProps = {
  ...baseProps,
  /**
   * 受控输入值，组件不会自行清空。
   * 类型: string
   * 默认值: ''
   */
  modelValue: { type: String, default: '' },
  /**
   * 输入占位文案。
   * 类型: string
   * 默认值: ''
   */
  placeholder: { type: String, default: '' },
  /**
   * 禁用输入与所有操作。
   * 类型: boolean
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 只读输入并禁用所有操作，包括停止、附件和语音。
   * 类型: boolean
   * 默认值: false
   */
  readonly: { type: Boolean, default: false },
  /**
   * readonly 的驼峰写法，任一为 true 时只读。
   * 默认值: false
   */
  readOnly: { type: Boolean, default: false },
  /**
   * 生成中状态：主按钮切换为停止，只触发 stop。
   * 类型: boolean
   * 默认值: false
   */
  loading: { type: Boolean, default: false },
  /**
   * 输入区域最大高度，数字按 px 处理，支持 CSS 长度或 calc/min/max/clamp 函数。
   * 类型: number | string
   * 默认值: 120
   */
  maxHeight: { type: [Number, String] as PropType<number | string>, default: 120 },
  /**
   * 底部安全区高度，键盘显示时由组件折叠，避免键盘上方重复留白。
   * 类型: number
   * 默认值: 0
   */
  safeAreaBottom: { type: Number, default: 0 },
  /**
   * 是否展示附件按钮和 attachment 插槽。
   * 类型: boolean
   * 默认值: true
   */
  showAttachment: { type: Boolean, default: true },
  /**
   * 是否展示语音意图按钮。
   * 类型: boolean
   * 默认值: true
   */
  showVoice: { type: Boolean, default: true }
}

export type SenderProps = ExtractPropTypes<typeof senderProps>
