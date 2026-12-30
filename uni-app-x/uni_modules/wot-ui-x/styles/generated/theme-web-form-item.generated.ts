// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'cell-title-font-size',
  'cell-title-font-size-large',
  'cell-title-line-height',
  'cell-title-line-height-large',
  'cell-value-color',
  'cell-value-font-size',
  'cell-value-font-size-large',
  'cell-value-line-height',
  'cell-value-line-height-large',
  'form-item-disabled-color',
  'form-item-error-message-color',
  'form-item-error-message-font-size',
  'form-item-error-message-line-height',
  'form-item-error-message-margin-top',
  'form-item-placeholder-color'
] as const
export type WebFormItemOwnToken = (typeof scopeTokenNames)[number]
export type WebFormItemToken = WebBaseToken | WebFormItemOwnToken
export type WebFormItemTheme = Record<WebFormItemToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebFormItemTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebFormItemTheme {
  const tokens = { ...base } as WebFormItemTheme
  const assign = (key: WebFormItemOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('cell-title-font-size', overrides.cellTitleFontSize, tokens['typography-body-size-main'])
  assign('cell-title-font-size-large', overrides.cellTitleFontSizeLarge, tokens['typography-body-size-extra-large'])
  assign('cell-title-line-height', overrides.cellTitleLineHeight, tokens['typography-body-line-height-size-main'])
  assign('cell-title-line-height-large', overrides.cellTitleLineHeightLarge, tokens['typography-body-line-height-size-extra-large'])
  assign('cell-value-color', overrides.cellValueColor, tokens['text-secondary'])
  assign('cell-value-font-size', overrides.cellValueFontSize, tokens['typography-body-size-main'])
  assign('cell-value-font-size-large', overrides.cellValueFontSizeLarge, tokens['typography-body-size-extra-large'])
  assign('cell-value-line-height', overrides.cellValueLineHeight, tokens['typography-body-line-height-size-main'])
  assign('cell-value-line-height-large', overrides.cellValueLineHeightLarge, tokens['typography-body-line-height-size-extra-large'])
  assign('form-item-disabled-color', overrides.formItemDisabledColor, tokens['text-disabled'])
  assign('form-item-error-message-color', overrides.formItemErrorMessageColor, tokens['danger-main'])
  assign('form-item-error-message-font-size', overrides.formItemErrorMessageFontSize, tokens['typography-label-size-main'])
  assign('form-item-error-message-line-height', overrides.formItemErrorMessageLineHeight, tokens['typography-label-line-height-size-small'])
  assign('form-item-error-message-margin-top', overrides.formItemErrorMessageMarginTop, tokens['spacing-super-tight'])
  assign('form-item-placeholder-color', overrides.formItemPlaceholderColor, tokens['text-placeholder'])
  return tokens
}
