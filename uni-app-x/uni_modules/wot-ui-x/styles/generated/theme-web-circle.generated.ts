// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['circle-text-color', 'circle-text-font-size', 'circle-text-line-height'] as const
export type WebCircleOwnToken = (typeof scopeTokenNames)[number]
export type WebCircleToken = WebBaseToken | WebCircleOwnToken
export type WebCircleTheme = Record<WebCircleToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCircleTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCircleTheme {
  const tokens = { ...base } as WebCircleTheme
  const assign = (key: WebCircleOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('circle-text-color', overrides.circleTextColor, 'currentColor')
  assign('circle-text-font-size', overrides.circleTextFontSize, tokens['typography-title-size-large'])
  assign('circle-text-line-height', overrides.circleTextLineHeight, tokens['typography-title-line-height-size-large'])
  return tokens
}
