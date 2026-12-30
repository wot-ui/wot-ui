/**
 * 将 docs 目录下 Markdown 中形如 ^(1.2.3) 的版本标记转换为 VitePress Badge 组件。
 * 仅处理普通文本内容，跳过代码块、行内代码，以及已经手写了 <Badge> 的行。
 */
import { type Plugin } from 'vite'

const VERSION_MARK_RE = /\^\((\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)\)/g
const RAW_BADGE_TAG_RE = /<Badge\b/g
const FENCE_OPEN_RE = /^(`{3,}|~{3,})(.*)$/
const FENCE_CLOSE_RE = /^(`{3,}|~{3,})[ \t]*$/
const THEMATIC_BREAK_RE = /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/
const ATX_HEADING_LINE_RE = /^#{1,6}(?:[ \t]|$)/
const LIST_ITEM_RE = /^([-+*]|\d{1,9}[.)])(?:([ \t]+)(.*)|()())$/
const ORDERED_MARKER_RE = /^\d+[.)]$/
const ORDERED_START_ONE_RE = /^1[.)]$/

interface CodeFenceState {
  char: '`' | '~'
  length: number
  containerIndent: number
}

interface MarkdownBlockState {
  fence: CodeFenceState | null
  listIndents: number[]
  inParagraph: boolean
}

function measureIndent(text: string, startCol = 0) {
  let col = startCol
  let index = 0
  while (index < text.length) {
    const ch = text[index]
    if (ch === ' ') {
      col += 1
      index += 1
    } else if (ch === '\t') {
      col += 4 - (col % 4)
      index += 1
    } else {
      break
    }
  }
  return { indent: col, rest: text.slice(index), index }
}

function tryOpenFence(rest: string, containerIndent: number): CodeFenceState | null {
  const openMatch = rest.match(FENCE_OPEN_RE)
  if (!openMatch) return null
  const marker = openMatch[1]
  const info = openMatch[2]
  if (marker[0] === '`' && info.includes('`')) return null
  return { char: marker[0] as '`' | '~', length: marker.length, containerIndent }
}

function advanceBlockState(line: string, state: MarkdownBlockState): boolean {
  const cleanLine = line.replace(/\r$/, '')
  const { indent, rest } = measureIndent(cleanLine)
  const isBlank = rest.length === 0

  if (state.fence) {
    if (isBlank) {
      state.inParagraph = false
      return true
    }
    if (indent < state.fence.containerIndent) {
      state.fence = null
    } else {
      if (indent - state.fence.containerIndent <= 3) {
        const closeMatch = rest.match(FENCE_CLOSE_RE)
        if (closeMatch && closeMatch[1][0] === state.fence.char && closeMatch[1].length >= state.fence.length) {
          state.fence = null
          state.inParagraph = false
          return true
        }
      }
      return true
    }
  }

  if (isBlank) {
    state.inParagraph = false
    return false
  }

  while (state.listIndents.length > 0 && indent < state.listIndents[state.listIndents.length - 1]) {
    state.listIndents.pop()
  }

  const containerIndent = state.listIndents.length > 0 ? state.listIndents[state.listIndents.length - 1] : 0
  const relIndent = indent - containerIndent
  if (relIndent >= 4 && !state.inParagraph) return true
  if (relIndent <= 3) {
    const opened = tryOpenFence(rest, containerIndent)
    if (opened) {
      state.fence = opened
      state.inParagraph = false
      return true
    }

    if (THEMATIC_BREAK_RE.test(rest)) {
      state.inParagraph = false
      return false
    }

    if (ATX_HEADING_LINE_RE.test(rest)) {
      state.inParagraph = false
      return false
    }

    const listMatch = rest.match(LIST_ITEM_RE)
    if (listMatch) {
      const marker = listMatch[1]
      const spaces = listMatch[2] ?? ''
      const afterSpaces = listMatch[3] ?? ''
      const isOrdered = ORDERED_MARKER_RE.test(marker)
      const canInterruptParagraph = afterSpaces.length > 0 && (!isOrdered || ORDERED_START_ONE_RE.test(marker))
      if (!state.inParagraph || canInterruptParagraph) {
        const markerEndCol = indent + marker.length
        const spaceCols = measureIndent(spaces, markerEndCol).indent - markerEndCol
        const contentIndent = afterSpaces.length === 0 || spaceCols >= 5 ? markerEndCol + 1 : markerEndCol + spaceCols
        state.listIndents.push(contentIndent)

        if (afterSpaces.length > 0) {
          if (spaceCols - (contentIndent - markerEndCol) >= 4) {
            state.inParagraph = false
            return true
          }
          const inlineFence = tryOpenFence(afterSpaces, contentIndent)
          if (inlineFence) {
            state.fence = inlineFence
            state.inParagraph = false
            return true
          }
        }

        state.inParagraph = afterSpaces.length > 0 && !THEMATIC_BREAK_RE.test(afterSpaces) && !ATX_HEADING_LINE_RE.test(afterSpaces)
        return false
      }
    }
  }

  state.inParagraph = true
  return false
}

function findInlineCodeRanges(line: string) {
  const ranges: Array<{ start: number; end: number }> = []
  let i = 0
  while (i < line.length) {
    if (line[i] === '\\' && i + 1 < line.length) {
      i += 2
      continue
    }
    if (line[i] !== '`') {
      i += 1
      continue
    }
    let tickLen = 0
    while (i + tickLen < line.length && line[i + tickLen] === '`') {
      tickLen += 1
    }
    let search = i + tickLen
    let closeEnd = -1
    while (search < line.length) {
      if (line[search] !== '`') {
        search += 1
        continue
      }
      let runLen = 0
      while (search + runLen < line.length && line[search + runLen] === '`') {
        runLen += 1
      }
      if (runLen === tickLen) {
        closeEnd = search + runLen
        break
      }
      search += runLen
    }
    if (closeEnd !== -1) {
      ranges.push({ start: i, end: closeEnd })
      i = closeEnd
    } else {
      i += tickLen
    }
  }
  return ranges
}

function replaceVersionMarkerOutsideInlineCode(line: string) {
  const ranges = findInlineCodeRanges(line)
  const isInsideInlineCode = (offset: number) => ranges.some((range) => offset >= range.start && offset < range.end)

  for (const match of line.matchAll(RAW_BADGE_TAG_RE)) {
    if (!isInsideInlineCode(match.index ?? 0)) return line
  }

  return line.replace(VERSION_MARK_RE, (full, version, offset) => {
    if (isInsideInlineCode(offset)) return full
    return `<Badge type="tip" text="v${version}" />`
  })
}

export function mdVersionBadgePlugin(): Plugin {
  return {
    name: 'md-version-badge',
    enforce: 'pre',
    async transform(code, id) {
      if (!id.endsWith('.md')) return
      if (!id.includes('/docs/')) return
      if (!/\^\([^)]+\)/.test(code)) return

      const lines = code.split('\n')
      const blockState: MarkdownBlockState = { fence: null, listIndents: [], inParagraph: false }

      const transformed = lines.map((line) => {
        if (advanceBlockState(line, blockState)) return line
        return replaceVersionMarkerOutsideInlineCode(line)
      })

      return {
        code: transformed.join('\n')
      }
    }
  }
}
