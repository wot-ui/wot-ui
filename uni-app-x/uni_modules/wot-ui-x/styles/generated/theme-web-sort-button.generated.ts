// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'sort-button-arrow-icon-size',
  'sort-button-color',
  'sort-button-color-active',
  'sort-button-font-weight-active',
  'sort-button-height',
  'sort-button-icon-color',
  'sort-button-icon-color-active',
  'sort-button-line-bottom',
  'sort-button-line-color',
  'sort-button-line-height',
  'sort-button-line-width',
  'sort-button-right-size',
  'sort-button-right-spacing-left',
  'sort-button-sort-spacing',
  'sort-button-text-font-size',
  'sort-button-text-line-height'
] as const
export type WebSortButtonOwnToken = (typeof scopeTokenNames)[number]
export type WebSortButtonToken = WebBaseToken | WebSortButtonOwnToken
export type WebSortButtonTheme = Record<WebSortButtonToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSortButtonTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSortButtonTheme {
  const tokens = { ...base } as WebSortButtonTheme
  const assign = (key: WebSortButtonOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('sort-button-arrow-icon-size', overrides.sortButtonArrowIconSize, tokens['n-24'])
  assign('sort-button-color', overrides.sortButtonColor, tokens['text-secondary'])
  assign('sort-button-color-active', overrides.sortButtonColorActive, tokens['text-main'])
  assign('sort-button-font-weight-active', overrides.sortButtonFontWeightActive, tokens['font-weight-medium'])
  assign('sort-button-height', overrides.sortButtonHeight, tokens['n-48'])
  assign('sort-button-icon-color', overrides.sortButtonIconColor, tokens['icon-auxiliary'])
  assign('sort-button-icon-color-active', overrides.sortButtonIconColorActive, tokens['primary-6'])
  assign('sort-button-line-bottom', overrides.sortButtonLineBottom, tokens['spacing-ultra-tight'])
  assign('sort-button-line-color', overrides.sortButtonLineColor, tokens['primary-6'])
  assign('sort-button-line-height', overrides.sortButtonLineHeight, tokens['n-4'])
  assign('sort-button-line-width', overrides.sortButtonLineWidth, tokens['n-24'])
  assign('sort-button-right-size', overrides.sortButtonRightSize, tokens['n-16'])
  assign('sort-button-right-spacing-left', overrides.sortButtonRightSpacingLeft, tokens['spacing-extra-tight'])
  assign('sort-button-sort-spacing', overrides.sortButtonSortSpacing, tokens['spacing-ultra-tight'])
  assign('sort-button-text-font-size', overrides.sortButtonTextFontSize, tokens['typography-body-size-main'])
  assign('sort-button-text-line-height', overrides.sortButtonTextLineHeight, tokens['typography-body-line-height-size-main'])
  return tokens
}
