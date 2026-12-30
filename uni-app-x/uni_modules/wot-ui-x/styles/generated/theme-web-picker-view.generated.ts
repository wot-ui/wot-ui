// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'picker-view-bg',
  'picker-view-column-item-color',
  'picker-view-column-item-disabled-color',
  'picker-view-column-item-font-size',
  'picker-view-column-item-font-weight-active',
  'picker-view-column-item-height',
  'picker-view-column-item-padding',
  'picker-view-disabled-opacity',
  'picker-view-mask-bg',
  'picker-view-mask-end-color',
  'picker-view-mask-start-color',
  'picker-view-padding',
  'picker-view-roller-bg',
  'picker-view-roller-border-radius'
] as const
export type WebPickerViewOwnToken = (typeof scopeTokenNames)[number]
export type WebPickerViewToken = WebBaseToken | WebPickerViewOwnToken
export type WebPickerViewTheme = Record<WebPickerViewToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebPickerViewTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebPickerViewTheme {
  const tokens = { ...base } as WebPickerViewTheme
  const assign = (key: WebPickerViewOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  const dark = mode === 'dark'
  assign('picker-view-bg', overrides.pickerViewBg, tokens['filled-oppo'])
  assign('picker-view-column-item-color', overrides.pickerViewColumnItemColor, tokens['text-main'])
  assign('picker-view-column-item-disabled-color', overrides.pickerViewColumnItemDisabledColor, tokens['text-disabled'])
  assign('picker-view-column-item-font-size', overrides.pickerViewColumnItemFontSize, tokens['typography-body-size-extra-large'])
  assign('picker-view-column-item-font-weight-active', overrides.pickerViewColumnItemFontWeightActive, tokens['font-weight-medium'])
  assign('picker-view-column-item-height', overrides.pickerViewColumnItemHeight, tokens['n-44'])
  assign('picker-view-column-item-padding', overrides.pickerViewColumnItemPadding, '0 ' + tokens['padding-tight'])
  assign('picker-view-disabled-opacity', overrides.pickerViewDisabledOpacity, tokens['opacity-disabled'])
  assign('picker-view-mask-start-color', overrides.pickerViewMaskStartColor, dark ? tokens['opac-10_85'] : tokens['opacwhite-10_85'])
  assign('picker-view-mask-end-color', overrides.pickerViewMaskEndColor, dark ? tokens['opac-5_20'] : tokens['opacwhite-5_20'])
  assign(
    'picker-view-mask-bg',
    overrides.pickerViewMaskBg,
    'linear-gradient(180deg, ' +
      tokens['picker-view-mask-start-color'] +
      ', ' +
      tokens['picker-view-mask-end-color'] +
      '), linear-gradient(0deg, ' +
      tokens['picker-view-mask-start-color'] +
      ', ' +
      tokens['picker-view-mask-end-color'] +
      ')'
  )
  assign('picker-view-padding', overrides.pickerViewPadding, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
  assign('picker-view-roller-bg', overrides.pickerViewRollerBg, tokens['filled-bottom'])
  assign('picker-view-roller-border-radius', overrides.pickerViewRollerBorderRadius, tokens['radius-main'])
  return tokens
}
