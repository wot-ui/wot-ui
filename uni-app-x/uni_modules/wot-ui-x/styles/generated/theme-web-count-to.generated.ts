// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'count-to-separator-text-font-size',
  'count-to-separator-text-line-height',
  'count-to-text-font-size',
  'count-to-text-line-height'
] as const
export type WebCountToOwnToken = (typeof scopeTokenNames)[number]
export type WebCountToToken = WebBaseToken | WebCountToOwnToken
export type WebCountToTheme = Record<WebCountToToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCountToTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCountToTheme {
  const tokens = { ...base } as WebCountToTheme
  const assign = (key: WebCountToOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('count-to-separator-text-font-size', overrides.countToSeparatorTextFontSize, tokens['typography-label-size-main'])
  assign('count-to-separator-text-line-height', overrides.countToSeparatorTextLineHeight, tokens['typography-label-line-height-size-main'])
  assign('count-to-text-font-size', overrides.countToTextFontSize, tokens['typography-body-size-ultra-large'])
  assign('count-to-text-line-height', overrides.countToTextLineHeight, tokens['typography-body-line-height-size-ultra-large'])
  return tokens
}
