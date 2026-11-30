import { splitDeclarations } from './table-view'

const lengthProperties = new Set(
  (
    'letter-spacing text-indent width height min-width min-height max-width max-height ' +
    'margin margin-top margin-right margin-bottom margin-left padding padding-top padding-right padding-bottom padding-left ' +
    'border border-width border-top border-right border-bottom border-left border-top-width border-right-width border-bottom-width border-left-width border-radius vertical-align'
  ).split(' ')
)

/**
 * 仅转换交给原生 view/text/image 的样式；内置 rich-text 的 HTML 内容不经过这里。
 * em 以当前元素的实际字号计算；没有根字号或视口基准的单位丢弃该声明，沿用布局/排版默认值。
 */
export function resolveRichTextNativeStyle(style: string, fontSize: string, lineHeight: string): string {
  let result = style
  // #ifdef APP
  const size = Number(/^(\d+(?:\.\d+)?)px$/i.exec(fontSize)?.[1] ?? 14)
  result = splitDeclarations(style)
    .flatMap((declaration) => {
      const colon = declaration.indexOf(':')
      if (colon < 0) return []
      const property = declaration.slice(0, colon).trim().toLowerCase()
      let value = declaration.slice(colon + 1).trim()
      if (property === 'font-size') value = fontSize
      else if (property === 'line-height') value = lineHeight
      else if (lengthProperties.has(property)) {
        value = value.replace(/(-?(?:\d+(?:\.\d*)?|\.\d+))em\b/gi, (_, amount: string) => `${Math.round(Number(amount) * size * 100) / 100}px`)
        if (/(?:\d|\.)(?:rem|vw|vh|vmin|vmax|dvw|dvh|svw|svh|lvw|lvh|ex|ch|cm|mm|in|pt|pc|q)\b/i.test(value)) return []
      }
      return value ? [`${property}:${value};`] : []
    })
    .join('')
  // #endif
  return result
}
