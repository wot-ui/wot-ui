// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'search-bg',
  'search-block-margin-right',
  'search-cancel-color',
  'search-cancel-font-size',
  'search-cancel-line-height',
  'search-clear-icon-color',
  'search-clear-icon-margin-left',
  'search-clear-icon-size',
  'search-cover-bg',
  'search-field-padding',
  'search-icon-color',
  'search-icon-size',
  'search-input-bg',
  'search-input-color',
  'search-input-font-size',
  'search-input-height',
  'search-input-line-height',
  'search-input-radius',
  'search-left-icon-margin-right',
  'search-light-bg',
  'search-light-block-bg',
  'search-light-cover-bg',
  'search-padding',
  'search-placeholder-color',
  'search-placeholder-font-size',
  'search-placeholder-line-height',
  'search-plain-bg',
  'search-plain-block-bg',
  'search-plain-block-border-color',
  'search-plain-cover-bg'
] as const
export type WebSearchOwnToken = (typeof scopeTokenNames)[number]
export type WebSearchToken = WebBaseToken | WebSearchOwnToken
export type WebSearchTheme = Record<WebSearchToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSearchTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSearchTheme {
  const tokens = { ...base } as WebSearchTheme
  const assign = (key: WebSearchOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('search-bg', overrides.searchBg, tokens['filled-oppo'])
  assign('search-block-margin-right', overrides.searchBlockMarginRight, tokens['spacing-extra-tight'])
  assign('search-cancel-color', overrides.searchCancelColor, tokens['primary-6'])
  assign('search-cancel-font-size', overrides.searchCancelFontSize, tokens['typography-body-size-main'])
  assign('search-cancel-line-height', overrides.searchCancelLineHeight, tokens['typography-body-line-height-size-main'])
  assign('search-clear-icon-color', overrides.searchClearIconColor, tokens['icon-disabled'])
  assign('search-clear-icon-margin-left', overrides.searchClearIconMarginLeft, tokens['spacing-super-tight'])
  assign('search-clear-icon-size', overrides.searchClearIconSize, tokens['n-20'])
  assign('search-cover-bg', overrides.searchCoverBg, tokens['filled-bottom'])
  assign('search-field-padding', overrides.searchFieldPadding, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
  assign('search-icon-color', overrides.searchIconColor, tokens['icon-secondary'])
  assign('search-icon-size', overrides.searchIconSize, tokens['typography-title-size-main'])
  assign('search-input-bg', overrides.searchInputBg, tokens['filled-bottom'])
  assign('search-input-color', overrides.searchInputColor, tokens['text-main'])
  assign('search-input-font-size', overrides.searchInputFontSize, tokens['typography-body-size-main'])
  assign('search-input-height', overrides.searchInputHeight, tokens['n-36'])
  assign('search-input-line-height', overrides.searchInputLineHeight, tokens['typography-body-line-height-size-main'])
  assign('search-input-radius', overrides.searchInputRadius, tokens['radius-full'])
  assign('search-left-icon-margin-right', overrides.searchLeftIconMarginRight, tokens['spacing-super-tight'])
  assign('search-light-bg', overrides.searchLightBg, tokens['filled-bottom'])
  assign('search-light-block-bg', overrides.searchLightBlockBg, tokens['filled-oppo'])
  assign('search-light-cover-bg', overrides.searchLightCoverBg, tokens['filled-oppo'])
  assign('search-padding', overrides.searchPadding, tokens['padding-tight'] + ' ' + tokens['padding-loose'])
  assign('search-placeholder-color', overrides.searchPlaceholderColor, tokens['text-placeholder'])
  assign('search-placeholder-font-size', overrides.searchPlaceholderFontSize, tokens['typography-body-size-main'])
  assign('search-placeholder-line-height', overrides.searchPlaceholderLineHeight, tokens['typography-body-line-height-size-main'])
  assign('search-plain-bg', overrides.searchPlainBg, tokens['filled-oppo'])
  assign('search-plain-block-bg', overrides.searchPlainBlockBg, tokens['filled-oppo'])
  assign('search-plain-block-border-color', overrides.searchPlainBlockBorderColor, tokens['border-light'])
  assign('search-plain-cover-bg', overrides.searchPlainCoverBg, tokens['filled-oppo'])
  return tokens
}
