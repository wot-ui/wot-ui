// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'radio-button-bg',
  'radio-button-border-radius',
  'radio-button-border-width',
  'radio-button-checked-bg',
  'radio-button-font-size',
  'radio-button-icon-color',
  'radio-button-icon-left',
  'radio-button-icon-right',
  'radio-button-icon-size',
  'radio-button-icon-top',
  'radio-button-line-height',
  'radio-button-margin',
  'radio-button-max-width',
  'radio-button-min-width',
  'radio-button-padding',
  'radio-button-shape-border-radius',
  'radio-button-shape-left',
  'radio-button-shape-right',
  'radio-button-shape-size',
  'radio-button-shape-top',
  'radio-checked-color',
  'radio-disabled',
  'radio-horizontal-margin',
  'radio-icon-size',
  'radio-label-color',
  'radio-label-font-size',
  'radio-label-line-height',
  'radio-label-margin',
  'radio-unchecked-color'
] as const
export type WebRadioOwnToken = (typeof scopeTokenNames)[number]
export type WebRadioToken = WebBaseToken | WebRadioOwnToken
export type WebRadioTheme = Record<WebRadioToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebRadioTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebRadioTheme {
  const tokens = { ...base } as WebRadioTheme
  const assign = (key: WebRadioOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('radio-button-bg', overrides.radioButtonBg, tokens['filled-bottom'])
  assign('radio-button-border-radius', overrides.radioButtonBorderRadius, tokens['radius-main'])
  assign('radio-button-border-width', overrides.radioButtonBorderWidth, tokens['n-1'])
  assign('radio-button-checked-bg', overrides.radioButtonCheckedBg, tokens['filled-oppo'])
  assign('radio-button-font-size', overrides.radioButtonFontSize, tokens['typography-body-size-main'])
  assign('radio-button-icon-color', overrides.radioButtonIconColor, tokens['icon-white'])
  assign('radio-button-icon-left', overrides.radioButtonIconLeft, tokens['n-4'])
  assign('radio-button-icon-right', overrides.radioButtonIconRight, tokens['n-4'])
  assign('radio-button-icon-size', overrides.radioButtonIconSize, tokens['n-10'])
  assign('radio-button-icon-top', overrides.radioButtonIconTop, 'calc(13 * ' + tokens['n-1'] + ')')
  assign('radio-button-line-height', overrides.radioButtonLineHeight, tokens['typography-body-line-height-size-main'])
  assign(
    'radio-button-margin',
    overrides.radioButtonMargin,
    tokens['spacing-zero'] + ' ' + tokens['spacing-extra-loose'] + ' ' + tokens['spacing-extra-loose'] + ' ' + tokens['spacing-zero']
  )
  assign('radio-button-max-width', overrides.radioButtonMaxWidth, '148px')
  assign('radio-button-min-width', overrides.radioButtonMinWidth, '74px')
  assign('radio-button-padding', overrides.radioButtonPadding, tokens['padding-extra-tight'] + ' ' + tokens['padding-extra-loose'])
  assign('radio-button-shape-border-radius', overrides.radioButtonShapeBorderRadius, tokens['radius-full'])
  assign('radio-button-shape-left', overrides.radioButtonShapeLeft, 'calc(-1 * ' + tokens['n-9'] + ')')
  assign('radio-button-shape-right', overrides.radioButtonShapeRight, 'calc(-1 * ' + tokens['n-9'] + ')')
  assign('radio-button-shape-size', overrides.radioButtonShapeSize, tokens['n-26'])
  assign('radio-button-shape-top', overrides.radioButtonShapeTop, 'calc(-1 * ' + tokens['n-11'] + ')')
  assign('radio-checked-color', overrides.radioCheckedColor, tokens['primary-6'])
  assign('radio-disabled', overrides.radioDisabled, tokens['opacity-disabled'])
  assign(
    'radio-horizontal-margin',
    overrides.radioHorizontalMargin,
    tokens['spacing-zero'] + ' ' + tokens['spacing-extra-loose'] + ' ' + tokens['spacing-zero'] + ' ' + tokens['spacing-zero']
  )
  assign('radio-icon-size', overrides.radioIconSize, tokens['n-22'])
  assign('radio-label-color', overrides.radioLabelColor, tokens['text-main'])
  assign('radio-label-font-size', overrides.radioLabelFontSize, tokens['typography-body-size-main'])
  assign('radio-label-line-height', overrides.radioLabelLineHeight, tokens['typography-body-line-height-size-main'])
  assign('radio-label-margin', overrides.radioLabelMargin, tokens['spacing-tight'])
  assign('radio-unchecked-color', overrides.radioUncheckedColor, tokens['coolgrey-3'])
  return tokens
}
