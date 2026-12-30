// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['overlay-bg'] as const
export type WebOverlayOwnToken = (typeof scopeTokenNames)[number]
export type WebOverlayToken = WebBaseToken | WebOverlayOwnToken
export type WebOverlayTheme = Record<WebOverlayToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebOverlayTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebOverlayTheme {
  const tokens = { ...base } as WebOverlayTheme
  const assign = (key: WebOverlayOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('overlay-bg', overrides.overlayBg, tokens['opac-7_55'])
  return tokens
}
