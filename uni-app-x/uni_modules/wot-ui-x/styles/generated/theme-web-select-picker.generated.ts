// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'select-picker-bg',
  'select-picker-footer-border-color',
  'select-picker-footer-padding',
  'select-picker-item-padding',
  'select-picker-loading-icon-size',
  'select-picker-loading-opacity',
  'select-picker-text-active-color',
  'select-picker-wrapper-max-height',
  'select-picker-wrapper-padding-horizontal'
] as const
export type WebSelectPickerOwnToken = (typeof scopeTokenNames)[number]
export type WebSelectPickerToken = WebBaseToken | WebSelectPickerOwnToken
export type WebSelectPickerTheme = Record<WebSelectPickerToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSelectPickerTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebSelectPickerTheme {
  const tokens = { ...base } as WebSelectPickerTheme
  const assign = (key: WebSelectPickerOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('select-picker-bg', overrides.selectPickerBg, tokens['filled-oppo'])
  assign('select-picker-footer-border-color', overrides.selectPickerFooterBorderColor, tokens['border-light'])
  assign('select-picker-footer-padding', overrides.selectPickerFooterPadding, tokens['padding-tight'] + ' ' + tokens['padding-loose'])
  assign('select-picker-item-padding', overrides.selectPickerItemPadding, tokens['padding-extra-loose'] + ' ' + tokens['padding-zero'])
  assign('select-picker-loading-icon-size', overrides.selectPickerLoadingIconSize, tokens['n-48'])
  assign('select-picker-loading-opacity', overrides.selectPickerLoadingOpacity, tokens['opacity-disabled'])
  assign('select-picker-text-active-color', overrides.selectPickerTextActiveColor, tokens['primary-6'])
  assign('select-picker-wrapper-max-height', overrides.selectPickerWrapperMaxHeight, tokens['n-375'])
  assign('select-picker-wrapper-padding-horizontal', overrides.selectPickerWrapperPaddingHorizontal, tokens['padding-main'])
  return tokens
}
