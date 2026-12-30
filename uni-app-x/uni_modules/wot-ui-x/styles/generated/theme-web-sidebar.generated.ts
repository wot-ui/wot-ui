// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['sidebar-bg', 'sidebar-height', 'sidebar-padding-bg', 'sidebar-width'] as const
export type WebSidebarOwnToken = (typeof scopeTokenNames)[number]
export type WebSidebarToken = WebBaseToken | WebSidebarOwnToken
export type WebSidebarTheme = Record<WebSidebarToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSidebarTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSidebarTheme {
  const tokens = { ...base } as WebSidebarTheme
  const assign = (key: WebSidebarOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('sidebar-bg', overrides.sidebarBg, tokens['filled-oppo'])
  assign('sidebar-height', overrides.sidebarHeight, '100%')
  assign('sidebar-padding-bg', overrides.sidebarPaddingBg, tokens['filled-oppo'])
  assign('sidebar-width', overrides.sidebarWidth, '114px')
  return tokens
}
