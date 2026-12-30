// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'tabbar-item-color-active',
  'tabbar-item-color-inactive',
  'tabbar-item-icon-size',
  'tabbar-item-title-font-size',
  'tabbar-item-title-line-height'
] as const
export type WebTabbarItemOwnToken = (typeof scopeTokenNames)[number]
export type WebTabbarItemToken = WebBaseToken | WebTabbarItemOwnToken
export type WebTabbarItemTheme = Record<WebTabbarItemToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTabbarItemTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTabbarItemTheme {
  const tokens = { ...base } as WebTabbarItemTheme
  const assign = (key: WebTabbarItemOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('tabbar-item-color-active', overrides.tabbarItemColorActive, tokens['primary-6'])
  assign('tabbar-item-color-inactive', overrides.tabbarItemColorInactive, tokens['text-main'])
  assign('tabbar-item-icon-size', overrides.tabbarItemIconSize, tokens['n-24'])
  assign('tabbar-item-title-font-size', overrides.tabbarItemTitleFontSize, tokens['typography-label-size-extra-small'])
  assign('tabbar-item-title-line-height', overrides.tabbarItemTitleLineHeight, tokens['typography-label-line-height-size-extra-small'])
  return tokens
}
