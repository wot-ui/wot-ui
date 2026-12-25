import type { AiCodeHighlighter, AiCodeHighlightToken } from '../../common/ai-contract'
import { richTextLimits, RichTextParseError, type RichTextParseErrorCode } from '../wd-rich-text/limits'
import { parseHtml } from '../wd-rich-text/parser'
import { compileRichText } from '../wd-rich-text/transform'
import type { RichTextTheme } from '../wd-rich-text/types'
import { lineLimit, render, type Block } from './blocks'

type RichBlock = Extract<Block, { kind: 'rich' }>
type CodeBlock = Extract<Block, { kind: 'code' }> & { tokens: AiCodeHighlightToken[] }
export type Snapshot = { blocks: (RichBlock | CodeBlock)[]; plain: string; reason?: RichTextParseErrorCode; truncated: boolean }

function visible(source: string) {
  const end = Math.min(source.length, lineLimit)
  const last = source.charCodeAt(end - 1)
  return source.slice(0, last >= 0xd800 && last <= 0xdbff ? end - 1 : end)
}

export function fallback(source: string, reason: RichTextParseErrorCode): Snapshot {
  const plain = visible(source)
  return { blocks: [], plain, reason, truncated: plain.length < source.length }
}

function highlight(code: string, language: string, limit: number, highlighter?: AiCodeHighlighter): AiCodeHighlightToken[] {
  const plain = [{ text: code }]
  if (!highlighter || !code) return plain
  try {
    const tokens = highlighter(code, language)
    if (!Array.isArray(tokens) || !tokens.length || tokens.length > Math.min(512, limit)) return plain
    let offset = 0
    const result: AiCodeHighlightToken[] = []
    for (const token of tokens) {
      if (typeof token.text !== 'string' || !token.text || !code.startsWith(token.text, offset)) return plain
      offset += token.text.length
      const type = token.type === 'keyword' || token.type === 'comment' || token.type === 'string' ? token.type : ''
      result.push({ text: token.text, type })
    }
    return offset === code.length ? result : plain
  } catch {
    return plain
  }
}

export function parseMarkdown(source: string, theme: RichTextTheme, highlighter?: AiCodeHighlighter): Snapshot {
  if (source.length > richTextLimits.input) return fallback(source, 'INPUT_LIMIT')
  try {
    const result = render(source)
    if (result.blocks.length > 128) return fallback(source, 'OUTPUT_LIMIT')
    const blocks: Snapshot['blocks'] = []
    let size = 0
    for (const block of result.blocks) {
      if (block.kind === 'rich') {
        size += JSON.stringify(compileRichText(result.blocks.length > 1 ? parseHtml(block.html) : [], { theme })).length
        blocks.push(block)
      } else {
        const tokens = highlight(block.text, block.language, result.remainingNodes + 1, block.closed ? highlighter : undefined)
        const escaped = block.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
        const nodes = 2 + (block.text ? tokens.length : 0)
        result.output.reserve(`<pre><code>${escaped}</code></pre>`.length, nodes)
        result.remainingNodes -= nodes
        size += JSON.stringify(tokens).length
        blocks.push({ ...block, tokens })
      }
      if (size > richTextLimits.output) return fallback(source, 'OUTPUT_LIMIT')
    }
    return { blocks, plain: '', truncated: false }
  } catch (error) {
    if (error instanceof RichTextParseError) return fallback(source, error.code)
    throw error
  }
}

export function createPreview(theme: RichTextTheme, highlighter?: AiCodeHighlighter) {
  let prefix = ''
  let previous: Snapshot | undefined
  return (source: string, streaming: boolean): Snapshot => {
    if (source.length > richTextLimits.input) return fallback(source, 'INPUT_LIMIT')
    const end = streaming ? Math.max(source.lastIndexOf('\r'), source.lastIndexOf('\n')) + 1 : source.length
    if (source.length - end > lineLimit) return fallback(source, 'INPUT_LIMIT')
    const complete = source.slice(0, end)
    if (!previous || prefix !== complete) {
      prefix = complete
      previous = parseMarkdown(complete, theme, highlighter)
    }
    if (previous.reason) return fallback(source, previous.reason)
    return { ...previous, plain: visible(source.slice(end)) }
  }
}
