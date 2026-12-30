// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'cell-arrow-color',
  'cell-arrow-margin-left',
  'cell-arrow-size',
  'cell-bg',
  'cell-bg-active',
  'cell-border-color',
  'cell-border-margin-horizontal',
  'cell-clear-color',
  'cell-icon-color',
  'cell-icon-size',
  'cell-icon-spacing-right',
  'cell-label-color',
  'cell-label-font-size',
  'cell-label-font-size-large',
  'cell-label-line-height',
  'cell-label-line-height-large',
  'cell-label-margin-top',
  'cell-margin-horizontal',
  'cell-padding',
  'cell-padding-large',
  'cell-placeholder-color',
  'cell-placeholder-font-size',
  'cell-placeholder-line-height',
  'cell-required-color',
  'cell-required-font-size',
  'cell-required-line-height',
  'cell-required-margin',
  'cell-tap-bg',
  'cell-theme-color',
  'cell-title-color',
  'cell-title-font-size',
  'cell-title-font-size-large',
  'cell-title-line-height',
  'cell-title-line-height-large',
  'cell-value-color',
  'cell-value-font-size',
  'cell-value-font-size-large',
  'cell-value-line-height',
  'cell-value-line-height-large',
  'cell-vertical-padding-top'
] as const
export type WebCellOwnToken = (typeof scopeTokenNames)[number]
export type WebCellToken = WebBaseToken | WebCellOwnToken
export type WebCellTheme = Record<WebCellToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCellTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCellTheme {
  const tokens = { ...base } as WebCellTheme
  const assign = (key: WebCellOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('cell-arrow-color', overrides.cellArrowColor, tokens['icon-auxiliary'])
  assign('cell-arrow-margin-left', overrides.cellArrowMarginLeft, tokens['spacing-tight'])
  assign('cell-arrow-size', overrides.cellArrowSize, tokens['n-20'])
  assign('cell-bg', overrides.cellBg, tokens['filled-oppo'])
  assign('cell-bg-active', overrides.cellBgActive, tokens['filled-bottom'])
  assign('cell-border-color', overrides.cellBorderColor, tokens['border-main'])
  assign('cell-border-margin-horizontal', overrides.cellBorderMarginHorizontal, tokens['spacing-loose'])
  assign('cell-clear-color', overrides.cellClearColor, tokens['icon-disabled'])
  assign('cell-icon-color', overrides.cellIconColor, tokens['icon-secondary'])
  assign('cell-icon-size', overrides.cellIconSize, tokens['n-20'])
  assign('cell-icon-spacing-right', overrides.cellIconSpacingRight, tokens['spacing-super-tight'])
  assign('cell-label-color', overrides.cellLabelColor, tokens['text-auxiliary'])
  assign('cell-label-font-size', overrides.cellLabelFontSize, tokens['typography-body-size-main'])
  assign('cell-label-font-size-large', overrides.cellLabelFontSizeLarge, tokens['typography-body-size-extra-large'])
  assign('cell-label-line-height', overrides.cellLabelLineHeight, tokens['typography-body-line-height-size-main'])
  assign('cell-label-line-height-large', overrides.cellLabelLineHeightLarge, tokens['typography-body-line-height-size-extra-large'])
  assign('cell-label-margin-top', overrides.cellLabelMarginTop, tokens['spacing-super-tight'])
  assign('cell-margin-horizontal', overrides.cellMarginHorizontal, tokens['spacing-loose'])
  assign('cell-padding', overrides.cellPadding, tokens['padding-loose'])
  assign('cell-padding-large', overrides.cellPaddingLarge, tokens['padding-extra-loose'])
  assign('cell-placeholder-color', overrides.cellPlaceholderColor, tokens['text-placeholder'])
  assign('cell-placeholder-font-size', overrides.cellPlaceholderFontSize, tokens['typography-body-size-main'])
  assign('cell-placeholder-line-height', overrides.cellPlaceholderLineHeight, tokens['typography-body-line-height-size-main'])
  assign('cell-required-color', overrides.cellRequiredColor, tokens['danger-main'])
  assign('cell-required-font-size', overrides.cellRequiredFontSize, tokens['typography-body-size-main'])
  assign('cell-required-line-height', overrides.cellRequiredLineHeight, tokens['typography-body-line-height-size-main'])
  assign('cell-required-margin', overrides.cellRequiredMargin, tokens['padding-super-tight'])
  assign('cell-tap-bg', overrides.cellTapBg, tokens['primary-1'])
  assign('cell-theme-color', overrides.cellThemeColor, tokens['primary-6'])
  assign('cell-title-color', overrides.cellTitleColor, tokens['text-main'])
  assign('cell-title-font-size', overrides.cellTitleFontSize, tokens['typography-body-size-main'])
  assign('cell-title-font-size-large', overrides.cellTitleFontSizeLarge, tokens['typography-body-size-extra-large'])
  assign('cell-title-line-height', overrides.cellTitleLineHeight, tokens['typography-body-line-height-size-main'])
  assign('cell-title-line-height-large', overrides.cellTitleLineHeightLarge, tokens['typography-body-line-height-size-extra-large'])
  assign('cell-value-color', overrides.cellValueColor, tokens['text-secondary'])
  assign('cell-value-font-size', overrides.cellValueFontSize, tokens['typography-body-size-main'])
  assign('cell-value-font-size-large', overrides.cellValueFontSizeLarge, tokens['typography-body-size-extra-large'])
  assign('cell-value-line-height', overrides.cellValueLineHeight, tokens['typography-body-line-height-size-main'])
  assign('cell-value-line-height-large', overrides.cellValueLineHeightLarge, tokens['typography-body-line-height-size-extra-large'])
  assign('cell-vertical-padding-top', overrides.cellVerticalPaddingTop, tokens['padding-extra-loose'])
  return tokens
}
