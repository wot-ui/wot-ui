// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['rate-active-color', 'rate-color', 'rate-disabled-opacity', 'rate-item-space', 'rate-size'] as const
export type WebRateOwnToken = (typeof scopeTokenNames)[number]
export type WebRateToken = WebBaseToken | WebRateOwnToken
export type WebRateTheme = Record<WebRateToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebRateTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebRateTheme {
  const tokens = { ...base } as WebRateTheme
  const assign = (key: WebRateOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('rate-active-color', overrides.rateActiveColor, tokens['classifyapplication-yellow-content'])
  assign('rate-color', overrides.rateColor, tokens['filled-extra-strong'])
  assign('rate-disabled-opacity', overrides.rateDisabledOpacity, tokens['opacity-disabled'])
  assign('rate-item-space', overrides.rateItemSpace, tokens['spacing-extra-tight'])
  assign('rate-size', overrides.rateSize, tokens['n-24'])
  return tokens
}
