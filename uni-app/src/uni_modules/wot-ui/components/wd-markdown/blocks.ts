import { RichTextParseError, richTextLimits } from '../wd-rich-text/limits'
import { Content, referenceKey } from './inline'

type Code = { kind: 'code'; language: string; text: string; closed: boolean }
type Section = Code | { kind: 'literal'; text: string } | { kind: 'lines'; lines: string[] }
export type Block = Code | { kind: 'rich'; html: string; imageOffset: number }

export const lineLimit = 8192

function sections(source: string, output: Content): Section[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n', richTextLimits.nodes + 1)
  if (lines.length > richTextLimits.nodes) throw new RichTextParseError('NODE_LIMIT', 'Markdown lines')
  if (lines.some((line) => line.length > lineLimit)) throw new RichTextParseError('INPUT_LIMIT', 'Markdown line')
  const parts: Section[] = []
  let group: string[] = []
  function flush() {
    if (group.length) parts.push({ kind: 'lines', lines: group })
    group = []
  }
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    const definition = /^ {0,3}\[([^[\]]{1,999})\]:[ \t]*(\S+)[ \t]*$/.exec(line)
    if (/^ {0,3}<!--/.test(line)) {
      flush()
      const start = index
      while (index + 1 < lines.length && !/-->/.test(lines[index])) index++
      parts.push({ kind: 'literal', text: lines.slice(start, index + 1).join('\n') })
    } else if (!line.trim()) flush()
    else if (fence && !(fence[1][0] === '`' && fence[2].includes('`'))) {
      flush()
      const language = fence[2].trim().split(/\s+/, 1)[0]
      const start = ++index
      while (index < lines.length) {
        const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(lines[index])
        if (close && close[1].startsWith(fence[1])) break
        index++
      }
      const text = lines.slice(start, index).join('\n') + (index < lines.length && index > start ? '\n' : '')
      parts.push({ kind: 'code', language: /^[\w.+-]{1,32}$/.test(language) ? language : '', text, closed: index < lines.length })
    } else if (/^ {0,3}<[a-z!/?]/i.test(line)) {
      flush()
      const start = index
      while (index + 1 < lines.length && lines[index + 1].trim()) index++
      parts.push({ kind: 'literal', text: lines.slice(start, index + 1).join('\n') })
    } else if (definition && referenceKey(definition[1])) {
      flush()
      const key = referenceKey(definition[1])
      if (!output.references.has(key)) output.references.set(key, definition[2])
    } else group.push(line)
  }
  flush()
  return parts
}

function cells(line: string): string[] {
  const row = line.trim()
  const result: string[] = []
  let start = row.startsWith('|') ? 1 : 0
  for (let index = start; index < row.length; index++) {
    if (row[index] === '\\') index++
    else if (row[index] === '|') {
      result.push(row.slice(start, index).trim())
      start = index + 1
    }
  }
  if (start < row.length) result.push(row.slice(start).trim())
  return result
}

function alignment(header: string, separator: string): string[] {
  if (!header.includes('|') || !separator.includes('|')) return []
  const markers = cells(separator)
  if (!markers.length || !markers.every((cell) => /^:?-+:?$/.test(cell)) || cells(header).length !== markers.length) return []
  if (markers.length > 32) throw new RichTextParseError('OUTPUT_LIMIT', 'Markdown table width')
  return markers.map((cell) => (cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'right') : 'left'))
}

function table(output: Content, lines: string[], index: number, align: string[]): number {
  const width = align.length * 144
  output.open('table', ` width="${width}"`)
  function row(line: string, tag: string) {
    const values = cells(line)
    output.open('tr')
    align.forEach((direction, column) => {
      output.open(tag, ` style="text-align:${direction}"`)
      output.inline(values[column] || '')
      output.close(tag)
    })
    output.close('tr')
  }
  output.open('thead')
  row(lines[index], 'th')
  output.close('thead')
  index += 2
  output.open('tbody')
  while (index < lines.length && lines[index].includes('|') && !blockStart.test(lines[index])) row(lines[index++], 'td')
  output.close('tbody')
  output.close('table')
  return index
}

const listItem = /^ {0,3}([-+*]|\d{1,6}[.)])[ \t]+(.*)$/
const blockStart = /^ {0,3}(?:>|#{1,6}(?:[ \t]|$)|(?:[-+*]|\d{1,6}[.)])[ \t]+)/
const underline = /^ {0,3}(=+|-+)[ \t]*$/

function list(output: Content, lines: string[], index: number, marker: string): number {
  const tag = marker.length > 1 ? 'ol' : 'ul'
  output.open(tag, tag === 'ol' ? ` start="${Number(marker.slice(0, -1))}"` : '')
  while (index < lines.length) {
    const item = listItem.exec(lines[index])
    if (!item || item[1].slice(-1) !== marker.slice(-1)) break
    const task = /^\[([ xX])\][ \t]+/.exec(item[2])
    output.open('li', task ? ` data-list="${task[1] === ' ' ? 'unchecked' : 'checked'}"` : '')
    output.inline(item[2].slice(task ? task[0].length : 0))
    output.close('li')
    index++
  }
  output.close(tag)
  return index
}

function paragraph(output: Content, lines: string[], tag: string) {
  output.open(tag)
  lines.forEach((line, index) => {
    output.inline(line.trim())
    if (index + 1 < lines.length) {
      if (line.endsWith('  ')) output.lineBreak()
      else output.text(' ')
    }
  })
  output.close(tag)
}

function renderLines(lines: string[], output: Content) {
  let index = 0
  while (index < lines.length) {
    const line = lines[index]
    const heading = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|$)/.exec(line)
    const item = listItem.exec(line)
    const align = alignment(line, lines[index + 1] || '')
    if (heading) {
      paragraph(output, [(heading[2] || '').trim().replace(/(^|[ \t])#+$/, '')], `h${heading[1].length}`)
      index++
    } else if (/^ {0,3}>/.test(line)) {
      const quote: string[] = []
      while (index < lines.length && /^ {0,3}>/.test(lines[index])) quote.push(lines[index++].replace(/^ {0,3}> ?/, ''))
      output.open('blockquote')
      paragraph(output, quote, 'p')
      output.close('blockquote')
    } else if (item) index = list(output, lines, index, item[1])
    else if (align.length) index = table(output, lines, index, align)
    else {
      const start = index++
      while (index < lines.length && !underline.test(lines[index]) && !blockStart.test(lines[index])) {
        if (alignment(lines[index], lines[index + 1] || '').length) break
        index++
      }
      const title = underline.exec(lines[index] || '')
      paragraph(output, lines.slice(start, index), title ? (title[1][0] === '=' ? 'h1' : 'h2') : 'p')
      if (title) index++
    }
  }
}

export function render(source: string) {
  const output = new Content()
  const blocks: Block[] = []
  let start = 0
  let imageOffset = 0
  function flush() {
    if (output.html.length > start) blocks.push({ kind: 'rich', html: output.html.slice(start), imageOffset })
    imageOffset = output.images
  }
  for (const part of sections(source, output)) {
    if (part.kind === 'lines') renderLines(part.lines, output)
    else if (part.kind === 'literal') {
      output.open('p')
      output.text(part.text)
      output.close('p')
    } else {
      flush()
      output.open('pre')
      output.open('code')
      output.text(part.text)
      output.close('code')
      output.close('pre')
      blocks.push(part)
      start = output.html.length
    }
  }
  flush()
  return { blocks, remainingNodes: output.remainingNodes, output }
}
