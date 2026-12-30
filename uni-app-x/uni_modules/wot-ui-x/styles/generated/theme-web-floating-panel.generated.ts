// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'floating-panel-bar-bg',
  'floating-panel-bar-height',
  'floating-panel-bar-radius',
  'floating-panel-bar-width',
  'floating-panel-bg',
  'floating-panel-content-bg',
  'floating-panel-header-height',
  'floating-panel-radius',
  'floating-panel-z-index'
] as const
export type WebFloatingPanelOwnToken = (typeof scopeTokenNames)[number]
export type WebFloatingPanelToken = WebBaseToken | WebFloatingPanelOwnToken
export type WebFloatingPanelTheme = Record<WebFloatingPanelToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebFloatingPanelTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebFloatingPanelTheme {
  const tokens = { ...base } as WebFloatingPanelTheme
  const assign = (key: WebFloatingPanelOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('floating-panel-bar-bg', overrides.floatingPanelBarBg, tokens['filled-strong'])
  assign('floating-panel-bar-height', overrides.floatingPanelBarHeight, tokens['n-4'])
  assign('floating-panel-bar-radius', overrides.floatingPanelBarRadius, tokens['radius-main'])
  assign('floating-panel-bar-width', overrides.floatingPanelBarWidth, tokens['n-36'])
  assign('floating-panel-bg', overrides.floatingPanelBg, tokens['filled-oppo'])
  assign('floating-panel-content-bg', overrides.floatingPanelContentBg, tokens['filled-oppo'])
  assign('floating-panel-header-height', overrides.floatingPanelHeaderHeight, tokens['n-32'])
  assign('floating-panel-radius', overrides.floatingPanelRadius, tokens['radius-large'])
  assign('floating-panel-z-index', overrides.floatingPanelZIndex, '99')
  return tokens
}
