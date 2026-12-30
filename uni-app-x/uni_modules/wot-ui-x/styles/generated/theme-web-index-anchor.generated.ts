// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'index-anchor-bg',
  'index-anchor-color',
  'index-anchor-font-size',
  'index-anchor-padding',
  'index-anchor-z-index'
] as const
export type WebIndexAnchorOwnToken = (typeof scopeTokenNames)[number]
export type WebIndexAnchorToken = WebBaseToken | WebIndexAnchorOwnToken
export type WebIndexAnchorTheme = Record<WebIndexAnchorToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebIndexAnchorTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebIndexAnchorTheme {
  const tokens = { ...base } as WebIndexAnchorTheme
  const assign = (key: WebIndexAnchorOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('index-anchor-bg', overrides.indexAnchorBg, tokens['filled-bottom'])
  assign('index-anchor-color', overrides.indexAnchorColor, tokens['text-main'])
  assign('index-anchor-font-size', overrides.indexAnchorFontSize, tokens['typography-body-size-main'])
  assign('index-anchor-padding', overrides.indexAnchorPadding, tokens['padding-main'])
  assign('index-anchor-z-index', overrides.indexAnchorZIndex, '1')
  return tokens
}
