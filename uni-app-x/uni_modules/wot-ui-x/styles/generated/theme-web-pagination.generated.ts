// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'pagination-bg',
  'pagination-icon-size',
  'pagination-message-color',
  'pagination-message-font-size',
  'pagination-message-line-height',
  'pagination-message-margin-top',
  'pagination-nav-width',
  'pagination-padding',
  'pagination-size-color',
  'pagination-size-current-color',
  'pagination-size-font-size',
  'pagination-size-line-height',
  'pagination-size-separator-margin'
] as const
export type WebPaginationOwnToken = (typeof scopeTokenNames)[number]
export type WebPaginationToken = WebBaseToken | WebPaginationOwnToken
export type WebPaginationTheme = Record<WebPaginationToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebPaginationTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebPaginationTheme {
  const tokens = { ...base } as WebPaginationTheme
  const assign = (key: WebPaginationOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('pagination-bg', overrides.paginationBg, tokens['filled-oppo'])
  assign('pagination-icon-size', overrides.paginationIconSize, tokens['n-16'])
  assign('pagination-message-color', overrides.paginationMessageColor, tokens['text-secondary'])
  assign('pagination-message-font-size', overrides.paginationMessageFontSize, tokens['typography-body-size-main'])
  assign('pagination-message-line-height', overrides.paginationMessageLineHeight, tokens['typography-body-line-height-size-main'])
  assign('pagination-message-margin-top', overrides.paginationMessageMarginTop, tokens['spacing-super-tight'])
  assign('pagination-nav-width', overrides.paginationNavWidth, tokens['n-64'])
  assign('pagination-padding', overrides.paginationPadding, tokens['padding-loose'])
  assign('pagination-size-color', overrides.paginationSizeColor, tokens['text-main'])
  assign('pagination-size-current-color', overrides.paginationSizeCurrentColor, tokens['primary-6'])
  assign('pagination-size-font-size', overrides.paginationSizeFontSize, tokens['typography-title-size-main'])
  assign('pagination-size-line-height', overrides.paginationSizeLineHeight, tokens['typography-title-line-height-size-main'])
  assign('pagination-size-separator-margin', overrides.paginationSizeSeparatorMargin, tokens['spacing-zero'] + ' ' + tokens['spacing-super-tight'])
  return tokens
}
