// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'navbar-arrow-size',
  'navbar-bg',
  'navbar-color',
  'navbar-desc-color',
  'navbar-desc-font-size',
  'navbar-height',
  'navbar-left-padding',
  'navbar-opacity-disabled',
  'navbar-title-font-size',
  'navbar-title-font-weight',
  'navbar-z-index'
] as const
export type WebNavbarOwnToken = (typeof scopeTokenNames)[number]
export type WebNavbarToken = WebBaseToken | WebNavbarOwnToken
export type WebNavbarTheme = Record<WebNavbarToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebNavbarTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebNavbarTheme {
  const tokens = { ...base } as WebNavbarTheme
  const assign = (key: WebNavbarOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('navbar-arrow-size', overrides.navbarArrowSize, tokens['n-24'])
  assign('navbar-bg', overrides.navbarBg, tokens['filled-oppo'])
  assign('navbar-color', overrides.navbarColor, tokens['text-main'])
  assign('navbar-desc-color', overrides.navbarDescColor, tokens['text-main'])
  assign('navbar-desc-font-size', overrides.navbarDescFontSize, tokens['typography-body-size-extra-large'])
  assign('navbar-height', overrides.navbarHeight, tokens['n-44'])
  assign('navbar-left-padding', overrides.navbarLeftPadding, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
  assign('navbar-opacity-disabled', overrides.navbarOpacityDisabled, tokens['opacity-disabled'])
  assign('navbar-title-font-size', overrides.navbarTitleFontSize, tokens['typography-title-size-main'])
  assign('navbar-title-font-weight', overrides.navbarTitleFontWeight, tokens['font-weight-medium'])
  assign('navbar-z-index', overrides.navbarZIndex, '10')
  return tokens
}
