import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import type { AiCodeHighlighter } from '../../common/ai-contract'
import { baseProps } from '../../common/props'
import type { RichTextParseErrorCode } from '../wd-rich-text/limits'

export const markdownProps = {
  ...baseProps,
  content: { type: String, default: '' },
  streaming: { type: Boolean, default: false },
  streamKey: { type: [String, Number], default: '' },
  selectable: { type: Boolean, default: true },
  highlighter: Function as PropType<AiCodeHighlighter>
}

export type MarkdownProps = ExtractPropTypes<typeof markdownProps>
export type MarkdownInstance = ComponentPublicInstance<MarkdownProps>
export type MarkdownCopy = { code: string; language: string }
export type MarkdownError = { source: 'parse'; code: RichTextParseErrorCode; truncated: boolean } | { source: 'image'; src: string; index: number }
