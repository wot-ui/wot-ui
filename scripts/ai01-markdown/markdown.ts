import { richTextLimits, RichTextParseError, type RichTextParseErrorCode } from '../../uni-app/src/uni_modules/wot-ui/components/wd-rich-text/limits'
import { lineLimit, render, type Widget } from './blocks'

type Snapshot = {
  content: string
  widgets: Widget[]
  plain: string
  truncated: boolean
  reason?: RichTextParseErrorCode
}

function visible(source: string): string {
  const end = Math.min(source.length, lineLimit)
  const last = source.charCodeAt(end - 1)
  return source.slice(0, last >= 0xd800 && last <= 0xdbff ? end - 1 : end)
}

function fallback(source: string, reason: RichTextParseErrorCode): Snapshot {
  const plain = visible(source)
  return { content: '', widgets: [], plain, truncated: plain.length < source.length, reason }
}

export function parseMarkdown(source: string): Snapshot {
  if (source.length > richTextLimits.input) return fallback(source, 'INPUT_LIMIT')
  try {
    return { ...render(source), plain: '', truncated: false }
  } catch (error) {
    if (error instanceof RichTextParseError) return fallback(source, error.code)
    throw error
  }
}

export function compileSnapshot<Result>(source: string, snapshot: Snapshot, compile: (content: string) => Result) {
  if (!snapshot.content) return { snapshot, tree: null }
  try {
    return { snapshot, tree: compile(snapshot.content) }
  } catch (error) {
    if (!(error instanceof Error) || error.name !== 'RichTextParseError' || !('code' in error)) throw error
    const reason = error.code
    if (reason !== 'INPUT_LIMIT' && reason !== 'NODE_LIMIT' && reason !== 'DEPTH_LIMIT' && reason !== 'OUTPUT_LIMIT') throw error
    return { snapshot: fallback(source, reason), tree: null }
  }
}

export class MarkdownStream {
  private generation = 0
  private active = false
  private chunks: string[] = []
  private length = 0
  private next = 0
  private exhausted = false

  start(source = '') {
    if (this.exhausted || !Number.isSafeInteger(this.generation + 1)) {
      this.exhausted = true
      this.active = false
      this.chunks = []
      throw new RangeError('Markdown generation limit reached')
    }
    this.generation++
    this.active = true
    this.chunks = []
    this.length = 0
    this.next = 0
    this.append(this.generation, source)
    return this.generation
  }

  private current(token: number) {
    return !this.exhausted && this.active && token === this.generation
  }

  replace(token: number, source: string) {
    return this.current(token) ? this.start(source) : null
  }

  append(token: number, chunk: string) {
    if (!this.current(token)) return false
    if (chunk && this.length <= richTextLimits.input) {
      const part = chunk.slice(0, richTextLimits.input + 1 - this.length)
      this.chunks.push(part)
      this.length += part.length
    }
    return true
  }

  preview(token: number): Snapshot | null {
    if (!this.current(token) || this.length < this.next) return null
    const step = this.length < 256 ? 1 : Math.max(128, Math.ceil(this.length / 16))
    this.next = this.length > richTextLimits.input ? this.length + 1 : Math.min(this.length + step, richTextLimits.input + 1)
    const source = this.chunks.join('')
    this.chunks = [source]
    if (source.length > richTextLimits.input) return fallback(source, 'INPUT_LIMIT')
    const end = Math.max(source.lastIndexOf('\r'), source.lastIndexOf('\n')) + 1
    if (source.length - end > lineLimit) return fallback(source, 'INPUT_LIMIT')
    const snapshot = parseMarkdown(source.slice(0, end))
    if (snapshot.reason) return fallback(source, snapshot.reason)
    snapshot.plain = visible(source.slice(end))
    return snapshot
  }

  stop(token: number) {
    if (!this.current(token)) return false
    this.active = false
    this.chunks = []
    return true
  }

  finish(token: number) {
    if (!this.current(token)) return null
    const source = this.chunks.join('')
    this.stop(token)
    return parseMarkdown(source)
  }
}
