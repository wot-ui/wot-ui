// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'datetime-picker-action-color',
  'datetime-picker-action-font-size',
  'datetime-picker-action-line-height',
  'datetime-picker-popup-radius',
  'datetime-picker-range-font-size',
  'datetime-picker-range-item-color',
  'datetime-picker-range-item-font-size',
  'datetime-picker-range-item-font-weight',
  'datetime-picker-range-item-line-color',
  'datetime-picker-range-item-line-height',
  'datetime-picker-range-item-line-placeholder-color',
  'datetime-picker-range-item-padding',
  'datetime-picker-range-item-placeholder-color',
  'datetime-picker-range-padding',
  'datetime-picker-range-separator-color',
  'datetime-picker-range-separator-height',
  'datetime-picker-range-separator-margin',
  'datetime-picker-range-separator-width',
  'datetime-picker-title-color',
  'datetime-picker-title-font-size',
  'datetime-picker-title-font-weight',
  'datetime-picker-title-height',
  'datetime-picker-title-line-height',
  'datetime-picker-title-padding',
  'popup-bg'
] as const
export type WebDatetimePickerOwnToken = (typeof scopeTokenNames)[number]
export type WebDatetimePickerToken = WebBaseToken | WebDatetimePickerOwnToken
export type WebDatetimePickerTheme = Record<WebDatetimePickerToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebDatetimePickerTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebDatetimePickerTheme {
  const tokens = { ...base } as WebDatetimePickerTheme
  const assign = (key: WebDatetimePickerOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('datetime-picker-action-color', overrides.datetimePickerActionColor, tokens['primary-6'])
  assign('datetime-picker-action-font-size', overrides.datetimePickerActionFontSize, tokens['typography-body-size-large'])
  assign('datetime-picker-action-line-height', overrides.datetimePickerActionLineHeight, tokens['typography-body-line-height-size-large'])
  assign(
    'datetime-picker-popup-radius',
    overrides.datetimePickerPopupRadius,
    tokens['radius-large'] + ' ' + tokens['radius-large'] + ' ' + tokens['radius-zero'] + ' ' + tokens['radius-zero']
  )
  assign('datetime-picker-range-font-size', overrides.datetimePickerRangeFontSize, tokens['typography-body-size-main'])
  assign('datetime-picker-range-item-color', overrides.datetimePickerRangeItemColor, tokens['primary-6'])
  assign('datetime-picker-range-item-font-size', overrides.datetimePickerRangeItemFontSize, tokens['typography-body-size-extra-large'])
  assign('datetime-picker-range-item-font-weight', overrides.datetimePickerRangeItemFontWeight, tokens['font-weight-medium'])
  assign('datetime-picker-range-item-line-color', overrides.datetimePickerRangeItemLineColor, tokens['primary-6'])
  assign(
    'datetime-picker-range-item-line-height',
    overrides.datetimePickerRangeItemLineHeight,
    tokens['typography-body-line-height-size-extra-large']
  )
  assign('datetime-picker-range-item-line-placeholder-color', overrides.datetimePickerRangeItemLinePlaceholderColor, tokens['border-main'])
  assign('datetime-picker-range-item-padding', overrides.datetimePickerRangeItemPadding, tokens['spacing-loose'] + ' ' + tokens['spacing-zero'])
  assign('datetime-picker-range-item-placeholder-color', overrides.datetimePickerRangeItemPlaceholderColor, tokens['text-placeholder'])
  assign('datetime-picker-range-padding', overrides.datetimePickerRangePadding, '0 ' + tokens['padding-loose'] + ' ' + tokens['padding-extra-loose'])
  assign('datetime-picker-range-separator-color', overrides.datetimePickerRangeSeparatorColor, tokens['text-auxiliary'])
  assign('datetime-picker-range-separator-height', overrides.datetimePickerRangeSeparatorHeight, tokens['stroke-main'])
  assign(
    'datetime-picker-range-separator-margin',
    overrides.datetimePickerRangeSeparatorMargin,
    tokens['spacing-zero'] + ' ' + tokens['spacing-tight']
  )
  assign('datetime-picker-range-separator-width', overrides.datetimePickerRangeSeparatorWidth, tokens['n-8'])
  assign('datetime-picker-title-color', overrides.datetimePickerTitleColor, tokens['text-main'])
  assign('datetime-picker-title-font-size', overrides.datetimePickerTitleFontSize, tokens['typography-title-size-main'])
  assign('datetime-picker-title-font-weight', overrides.datetimePickerTitleFontWeight, tokens['font-weight-medium'])
  assign('datetime-picker-title-height', overrides.datetimePickerTitleHeight, tokens['n-56'])
  assign('datetime-picker-title-line-height', overrides.datetimePickerTitleLineHeight, tokens['typography-title-line-height-size-main'])
  assign('datetime-picker-title-padding', overrides.datetimePickerTitlePadding, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
  assign('popup-bg', overrides.popupBg, tokens['filled-oppo'])
  return tokens
}
