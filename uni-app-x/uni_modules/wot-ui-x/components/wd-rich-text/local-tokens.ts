import type { ResolvedTheme } from '../../styles/theme'
import type { RichTextTheme } from './types'

/** 旧 `$rich-text-line-height: 1.7`；x 无对应生成键，保留旧比例。 */
export const RICH_TEXT_LINE_HEIGHT_RATIO = 1.7

const customStyleProperties = [
  'color',
  'font-size',
  'line-height',
  '--wot-rich-text-color',
  '--wot-rich-text-font-size',
  '--wot-rich-text-line-height',
  '--wot-rich-text-link-color',
  '--wot-rich-text-video-height',
  '--wot-rich-text-image-state-min-height',
  '--wot-rich-text-image-state-color',
  '--wot-rich-text-image-state-bg'
]

/** 按引号和括号层级切分声明，避免 font-family 中的分号被误判。 */
function declarations(value: string): string[] {
  const result: string[] = []
  let start = 0
  let quote = ''
  let depth = 0
  for (let index = 0; index < value.length; index++) {
    const char = value[index]
    if (quote) {
      if (char === quote && value[index - 1] !== '\\') quote = ''
    } else if (char === '"' || char.charCodeAt(0) === 39) quote = char
    else if (char === '(') depth++
    else if (char === ')') depth--
    else if (char === ';' && depth === 0) {
      result.push(value.slice(start, index))
      start = index + 1
    }
    if (depth < 0) return result
  }
  if (!quote && depth === 0) result.push(value.slice(start))
  return result
}

/** 把内容或 customStyle 中的 `var(--wot-*)` 逐层还原为已解析令牌。 */
export function resolveCssVars(value: string, tokens: Record<string, string>): string {
  let current = value
  for (let round = 0; round < 6; round++) {
    const next = current.replace(/var\(\s*--wot-([\w-]+)\s*(?:,\s*([^()]*))?\)/g, (match, key: string, fallback: string | undefined) => {
      const token = tokens[key]
      if (token) return token
      return fallback && fallback.trim() ? fallback.trim() : match
    })
    if (next === current) return next
    current = next
  }
  return current
}

/** 解析 customStyle 的受支持声明；未知属性、变量引用和注入片段直接忽略。 */
export function parseRichTextCustomStyle(customStyle: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const declaration of declarations(customStyle)) {
    const colon = declaration.indexOf(':')
    if (colon < 0) continue
    const property = declaration.slice(0, colon).trim().toLowerCase()
    const content = declaration.slice(colon + 1).trim()
    if (!customStyleProperties.includes(property) || !content) continue
    if (/[\\{}<>!]|\/\*|url\s*\(|expression\s*\(|@import/i.test(content)) continue
    result[property] = content
  }
  return result
}

function toFiniteNumber(value: string): number | null {
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** 字号统一解析成 px；相对单位按当前字号换算，保证原生 text 得到具体值。 */
export function resolveFontSize(value: string, base = 14): string {
  const trimmed = value.trim()
  const px = /^(-?\d+(?:\.\d+)?)px$/i.exec(trimmed)
  if (px) return `${Number(px[1])}px`
  const em = /^(-?\d+(?:\.\d+)?)em$/i.exec(trimmed)
  if (em) return `${Math.round(base * Number(em[1]) * 100) / 100}px`
  const percent = /^(-?\d+(?:\.\d+)?)%$/.exec(trimmed)
  if (percent) return `${Math.round(base * (Number(percent[1]) / 100) * 100) / 100}px`
  const numeric = toFiniteNumber(trimmed)
  if (numeric !== null && numeric > 0) return `${numeric}px`
  return ''
}

/** 行高解析成 px；无单位、em、% 都以当前字号为基准。 */
export function resolveLineHeight(value: string, fontSize: string): string {
  const trimmed = value.trim()
  const size = Number(/^(\d+(?:\.\d+)?)px$/.exec(fontSize)?.[1] ?? 14)
  if (/^-?\d+(?:\.\d+)?px$/i.test(trimmed)) return trimmed
  const em = /^(-?\d+(?:\.\d+)?)(em)?$/i.exec(trimmed)
  if (em) return `${Math.round(size * Number(em[1]) * 100) / 100}px`
  const percent = /^(-?\d+(?:\.\d+)?)%$/.exec(trimmed)
  if (percent) return `${Math.round(size * (Number(percent[1]) / 100) * 100) / 100}px`
  let fallback = /^\d+(?:\.\d+)?rem$/i.test(trimmed) ? trimmed : ''
  // App 没有 HTML 根字号基准，不能把 rem 原样交给原生样式。
  // #ifdef APP
  fallback = ''
  // #endif
  return fallback
}

/**
 * 计算组件最终主题。
 * 优先级：customStyle 直接声明 > customStyle 的 `--wot-rich-text-*` > 全局主题令牌。
 */
export function resolveRichTextTheme(tokens: ResolvedTheme, customStyle = ''): RichTextTheme {
  const overrides = parseRichTextCustomStyle(customStyle)
  const directFontSize = overrides['font-size']
  const varFontSize = overrides['--wot-rich-text-font-size']
  const fontSize =
    resolveFontSize(directFontSize || '') ||
    resolveFontSize(resolveCssVars(varFontSize || '', tokens)) ||
    resolveFontSize(tokens['rich-text-font-size']) ||
    '14px'
  const directLineHeight = overrides['line-height']
  const varLineHeight = overrides['--wot-rich-text-line-height']
  const lineHeight =
    resolveLineHeight(directLineHeight || '', fontSize) ||
    resolveLineHeight(resolveCssVars(varLineHeight || '', tokens), fontSize) ||
    resolveLineHeight(tokens['rich-text-line-height'], fontSize)
  const color = resolveCssVars(overrides['color'] || overrides['--wot-rich-text-color'] || '', tokens).trim() || tokens['rich-text-color']
  const linkColor = resolveCssVars(overrides['--wot-rich-text-link-color'] || '', tokens).trim() || tokens['primary-6']
  const videoHeight = resolveCssVars(overrides['--wot-rich-text-video-height'] || '', tokens).trim() || tokens['rich-text-video-height']
  const imageStateMinHeight =
    resolveCssVars(overrides['--wot-rich-text-image-state-min-height'] || '', tokens).trim() || tokens['rich-text-image-state-min-height']
  const imageStateColor = resolveCssVars(overrides['--wot-rich-text-image-state-color'] || '', tokens).trim() || tokens['rich-text-image-state-color']
  const imageStateBg = resolveCssVars(overrides['--wot-rich-text-image-state-bg'] || '', tokens).trim() || tokens['rich-text-image-state-bg']
  // 内容样式可能引用组件定制变量，把最终值并入令牌表后统一还原。
  const mergedTokens: Record<string, string> = { ...(tokens as unknown as Record<string, string>) }
  const register = (key: string, value: string) => {
    if (value) mergedTokens[key] = value
  }
  register('rich-text-color', color)
  register('rich-text-font-size', fontSize)
  register('rich-text-line-height', lineHeight)
  register('rich-text-link-color', linkColor)
  register('rich-text-video-height', videoHeight)
  register('rich-text-image-state-min-height', imageStateMinHeight)
  register('rich-text-image-state-color', imageStateColor)
  register('rich-text-image-state-bg', imageStateBg)
  return {
    tokens: mergedTokens,
    color,
    fontSize,
    lineHeight,
    linkColor,
    borderColor: tokens['border-main'],
    videoHeight,
    imageStateMinHeight,
    imageStateColor,
    imageStateBg
  }
}
