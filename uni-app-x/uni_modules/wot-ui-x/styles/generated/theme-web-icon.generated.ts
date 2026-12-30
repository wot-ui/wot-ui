// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['icon-font-size'] as const
export type WebIconOwnToken = (typeof scopeTokenNames)[number]
export type WebIconToken = WebBaseToken | WebIconOwnToken
export type WebIconTheme = Record<WebIconToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebIconTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebIconTheme {
  const tokens = { ...base } as WebIconTheme
  const assign = (key: WebIconOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('icon-font-size', overrides.iconFontSize, tokens['typography-body-size-main'])
  return tokens
}
