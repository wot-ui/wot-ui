import { sanitizeAiUrl } from '../../common/ai-contract'
import { richTextLimits, RichTextParseError } from '../wd-rich-text/limits'
import { resolveResourceUrl, sanitizeUrl } from '../wd-rich-text/resource'

export function referenceKey(label: string): string {
  return label
    .trim()
    .replace(/[ \t]+/g, ' ')
    .toLowerCase()
}

function escape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function destination(value: string, image: boolean): string {
  if (!value || value.length > 2048 || /[\s"'<>\\]/.test(value) || !sanitizeAiUrl(value).safe) return ''
  if (closeDestination(value + ')', 0) !== value.length) return ''
  const head = value.split(/[/?#]/, 1)[0]
  if (/[%&]/.test(head) || (head.includes(':') && !/^[a-z][a-z\d+.-]*:/i.test(value))) return ''
  if (/^https?:/i.test(value) && !/^https?:\/\/[^/?#]+/i.test(value)) return ''
  return image ? resolveResourceUrl(value) : sanitizeUrl(value)
}

function closeDestination(line: string, start: number): number {
  let depth = 1
  for (let index = start; index < line.length; index++) {
    if (line[index] === '\\') index++
    else if (line[index] === '(') depth++
    else if (line[index] === ')' && --depth === 0) return index
  }
  return -1
}

export class Content {
  html = ''
  private count = 0
  private reservedSize = 0
  images = 0
  private depth = 0
  readonly references = new Map<string, string>()

  get remainingNodes() {
    return richTextLimits.nodes - this.count
  }

  reserve(fragmentSize: number, nodes: number) {
    this.count += nodes
    this.reservedSize += fragmentSize
    if (this.count > richTextLimits.nodes) throw new RichTextParseError('NODE_LIMIT', 'Markdown nodes')
    if (this.html.length + this.reservedSize > richTextLimits.input) throw new RichTextParseError('OUTPUT_LIMIT', 'RichText input')
  }

  private write(fragment: string, node = true) {
    if (node && ++this.count > richTextLimits.nodes) throw new RichTextParseError('NODE_LIMIT', 'Markdown nodes')
    if (this.html.length + this.reservedSize + fragment.length > richTextLimits.input) throw new RichTextParseError('OUTPUT_LIMIT', 'RichText input')
    this.html += fragment
  }

  open(tag: string, attrs = '') {
    if (++this.depth > richTextLimits.depth) throw new RichTextParseError('DEPTH_LIMIT', 'Markdown nesting')
    this.write(`<${tag}${attrs}>`)
  }

  close(tag: string) {
    this.depth--
    this.write(`</${tag}>`, false)
  }

  text(value: string) {
    if (value) this.write(escape(value))
  }

  lineBreak() {
    this.write('<br>')
  }

  private link(line: string, start: number, image: boolean): number {
    const begin = start + (image ? 2 : 1)
    const end = line.indexOf(']', begin)
    if (end < 0) {
      this.text(line.slice(start))
      return line.length
    }
    const label = line.slice(begin, end)
    let after = end + 1
    let target: string | undefined
    if (line[after] === '(') {
      const close = closeDestination(line, after + 1)
      if (close >= 0) target = line.slice(after + 1, close)
      after = close < 0 ? line.length : close + 1
    } else if (line[after] === '[') {
      const close = line.indexOf(']', after + 1)
      if (close >= 0) target = this.references.get(referenceKey(line.slice(after + 1, close) || label))
      after = close < 0 ? line.length : close + 1
    } else {
      target = this.references.get(referenceKey(label))
    }
    const url = target && !label.includes('[') && !label.includes('\\') ? destination(target, image) : ''
    if (!url) this.text(line.slice(start, after))
    else if (image) {
      if (++this.images > 64) throw new RichTextParseError('OUTPUT_LIMIT', 'Markdown images')
      this.write(`<img src="${escape(url)}" alt="${escape(label)}">`)
    } else {
      this.open('a', ` href="${escape(url)}"`)
      this.text(label)
      this.close('a')
    }
    return after
  }

  inline(line: string) {
    const tokens = /\\[!`*_[\]~|\\]|`+|!\[|\[|\*+|_+|~+|<[a-z!/?]/gi
    let offset = 0
    let match: RegExpExecArray | null
    while ((match = tokens.exec(line))) {
      this.text(line.slice(offset, match.index))
      const marker = match[0]
      offset = tokens.lastIndex
      if (marker[0] === '<') {
        this.text(line.slice(match.index))
        return
      }
      if (marker[0] === '\\') this.text(marker.slice(1))
      else if (marker === '[' || marker === '![') offset = this.link(line, match.index, marker === '![')
      else {
        const tag = marker[0] === '`' ? 'code' : marker === '~~' ? 's' : marker.length === 2 ? 'strong' : 'em'
        if (marker === '~' || (marker[0] === '_' && /[a-z\d]/i.test(line.charAt(match.index - 1)))) {
          this.text(marker)
          continue
        }
        const end = marker.length > 2 ? -1 : line.indexOf(marker, offset)
        if (end < 0) {
          if (tag === 'code') {
            this.text(line.slice(match.index))
            return
          }
          this.text(marker)
          continue
        }
        const body = line.slice(offset, end)
        if (tag !== 'code' && (/^\s|\s$/.test(body) || body.includes('[') || body.includes('`') || body.includes('<'))) {
          this.text(marker)
          continue
        }
        this.open(tag)
        this.text(body)
        this.close(tag)
        offset = end + marker.length
      }
      tokens.lastIndex = offset
    }
    this.text(line.slice(offset))
  }
}
