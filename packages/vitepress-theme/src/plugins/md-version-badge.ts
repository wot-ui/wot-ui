/**
 * 将 docs 目录下 Markdown 中形如 ^(1.2.3) 的版本标记转换为 VitePress Badge 组件。
 * 仅处理普通文本内容，跳过代码块、行内代码，以及已经手写了 <Badge> 的行。
 */
import { type Plugin } from 'vite'

const VERSION_MARK_RE = /\^\((\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)\)/g
const RAW_BADGE_TAG_RE = /<Badge\b/g
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/

interface CodeFenceState {
  char: '`' | '~'
  length: number
}

function updateFenceState(line: string, current: CodeFenceState | null): { state: CodeFenceState | null; isFenceLine: boolean } {
  const cleanLine = line.replace(/\r$/, '')
  if (current) {
    const closeMatch = cleanLine.match(FENCE_CLOSE_RE)
    if (closeMatch && closeMatch[1][0] === current.char && closeMatch[1].length >= current.length) {
      return { state: null, isFenceLine: true }
    }
    return { state: current, isFenceLine: false }
  }
  const openMatch = cleanLine.match(FENCE_OPEN_RE)
  if (!openMatch) return { state: null, isFenceLine: false }
  const marker = openMatch[1]
  const info = openMatch[2]
  if (marker[0] === '`' && info.includes('`')) return { state: null, isFenceLine: false }
  return { state: { char: marker[0] as '`' | '~', length: marker.length }, isFenceLine: true }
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
      let fence: CodeFenceState | null = null

      const transformed = lines.map((line) => {
        const wasInFence = fence !== null
        const next = updateFenceState(line, fence)
        fence = next.state
        if (next.isFenceLine || wasInFence) return line
        return replaceVersionMarkerOutsideInlineCode(line)
      })

      return {
        code: transformed.join('\n')
      }
    }
  }
}
