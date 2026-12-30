// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['popup-bg', 'popup-close-color', 'popup-close-margin', 'popup-close-size', 'popup-radius'] as const
export type WebPopupOwnToken = (typeof scopeTokenNames)[number]
export type WebPopupToken = WebBaseToken | WebPopupOwnToken
export type WebPopupTheme = Record<WebPopupToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebPopupTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebPopupTheme {
  const tokens = { ...base } as WebPopupTheme
  const assign = (key: WebPopupOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('popup-bg', overrides.popupBg, tokens['filled-oppo'])
  assign('popup-close-color', overrides.popupCloseColor, tokens['icon-auxiliary'])
  assign('popup-close-margin', overrides.popupCloseMargin, tokens['spacing-loose'])
  assign('popup-close-size', overrides.popupCloseSize, tokens['n-24'])
  assign('popup-radius', overrides.popupRadius, tokens['radius-large'])
  return tokens
}
