// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'picker-action-color-cancel',
  'picker-action-color-confirm',
  'picker-action-disabled-color',
  'picker-action-font-size',
  'picker-bg',
  'picker-radius',
  'picker-title-color',
  'picker-title-font-size',
  'picker-title-font-weight',
  'picker-title-line-height',
  'picker-toolbar-height'
] as const
export type WebPickerOwnToken = (typeof scopeTokenNames)[number]
export type WebPickerToken = WebBaseToken | WebPickerOwnToken
export type WebPickerTheme = Record<WebPickerToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebPickerTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebPickerTheme {
  const tokens = { ...base } as WebPickerTheme
  const assign = (key: WebPickerOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('picker-action-color-cancel', overrides.pickerActionColorCancel, tokens['text-secondary'])
  assign('picker-action-color-confirm', overrides.pickerActionColorConfirm, tokens['primary-6'])
  assign('picker-action-disabled-color', overrides.pickerActionDisabledColor, tokens['text-disabled'])
  assign('picker-action-font-size', overrides.pickerActionFontSize, tokens['typography-body-size-extra-large'])
  assign('picker-bg', overrides.pickerBg, tokens['filled-oppo'])
  assign('picker-radius', overrides.pickerRadius, tokens['radius-large'])
  assign('picker-title-color', overrides.pickerTitleColor, tokens['text-main'])
  assign('picker-title-font-size', overrides.pickerTitleFontSize, tokens['typography-title-size-main'])
  assign('picker-title-font-weight', overrides.pickerTitleFontWeight, tokens['font-weight-medium'])
  assign('picker-title-line-height', overrides.pickerTitleLineHeight, tokens['typography-title-line-height-size-main'])
  assign('picker-toolbar-height', overrides.pickerToolbarHeight, tokens['n-44'])
  return tokens
}
