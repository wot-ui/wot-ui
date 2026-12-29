/**
 * 将 docs 目录下 Markdown 中形如 ^(1.2.3) 的版本标记转换为 VitePress Badge 组件。
 * 仅处理普通文本内容，跳过代码块、行内代码，以及已经手写了 <Badge> 的行。
 */
import { type Plugin } from 'vite'

const VERSION_MARK_RE = /\^\((\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)\)/g
const INLINE_CODE_RE = /`[^`]*`/g
const RAW_BADGE_TAG_RE = /<Badge\b/g

function replaceVersionMarkerOutsideInlineCode(line: string) {
  const ranges: Array<{ start: number; end: number }> = []
  for (const match of line.matchAll(INLINE_CODE_RE)) {
    ranges.push({
      start: match.index || 0,
      end: (match.index || 0) + match[0].length
    })
  }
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
      let inFence = false

      const transformed = lines.map((line) => {
        const trimmed = line.trim()
        if (trimmed.startsWith('```')) {
          inFence = !inFence
          return line
        }
        if (inFence) return line
        return replaceVersionMarkerOutsideInlineCode(line)
      })

      return {
        code: transformed.join('\n')
      }
    }
  }
}
