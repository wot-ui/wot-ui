// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'sidebar-item-bg',
  'sidebar-item-bg-active',
  'sidebar-item-border-radius',
  'sidebar-item-color',
  'sidebar-item-color-active',
  'sidebar-item-color-disabled',
  'sidebar-item-font-size',
  'sidebar-item-font-weight-active',
  'sidebar-item-icon-margin-right',
  'sidebar-item-icon-size',
  'sidebar-item-indicator-height',
  'sidebar-item-indicator-width',
  'sidebar-item-line-height',
  'sidebar-item-min-height',
  'sidebar-item-padding'
] as const
export type WebSidebarItemOwnToken = (typeof scopeTokenNames)[number]
export type WebSidebarItemToken = WebBaseToken | WebSidebarItemOwnToken
export type WebSidebarItemTheme = Record<WebSidebarItemToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSidebarItemTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSidebarItemTheme {
  const tokens = { ...base } as WebSidebarItemTheme
  const assign = (key: WebSidebarItemOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('sidebar-item-bg', overrides.sidebarItemBg, tokens['filled-bottom'])
  assign('sidebar-item-bg-active', overrides.sidebarItemBgActive, tokens['filled-oppo'])
  assign('sidebar-item-border-radius', overrides.sidebarItemBorderRadius, tokens['radius-large'])
  assign('sidebar-item-color', overrides.sidebarItemColor, tokens['text-main'])
  assign('sidebar-item-color-active', overrides.sidebarItemColorActive, tokens['primary-6'])
  assign('sidebar-item-color-disabled', overrides.sidebarItemColorDisabled, tokens['text-disabled'])
  assign('sidebar-item-font-size', overrides.sidebarItemFontSize, tokens['typography-body-size-main'])
  assign('sidebar-item-font-weight-active', overrides.sidebarItemFontWeightActive, tokens['font-weight-semibold'])
  assign('sidebar-item-icon-margin-right', overrides.sidebarItemIconMarginRight, tokens['padding-ultra-tight'])
  assign('sidebar-item-icon-size', overrides.sidebarItemIconSize, tokens['n-20'])
  assign('sidebar-item-indicator-height', overrides.sidebarItemIndicatorHeight, tokens['n-20'])
  assign('sidebar-item-indicator-width', overrides.sidebarItemIndicatorWidth, tokens['n-2'])
  assign('sidebar-item-line-height', overrides.sidebarItemLineHeight, tokens['typography-body-line-height-size-main'])
  assign('sidebar-item-min-height', overrides.sidebarItemMinHeight, tokens['n-52'])
  assign('sidebar-item-padding', overrides.sidebarItemPadding, tokens['padding-extra-tight'] + ' ' + tokens['padding-extra-loose'])
  return tokens
}
