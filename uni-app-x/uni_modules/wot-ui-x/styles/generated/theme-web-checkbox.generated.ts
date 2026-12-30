// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'checkbox-button-bg',
  'checkbox-button-bg-checked',
  'checkbox-button-border-radius',
  'checkbox-button-border-width',
  'checkbox-button-font-size',
  'checkbox-button-icon-color',
  'checkbox-button-icon-left',
  'checkbox-button-icon-right',
  'checkbox-button-icon-size',
  'checkbox-button-icon-top',
  'checkbox-button-line-height',
  'checkbox-button-margin',
  'checkbox-button-max-width',
  'checkbox-button-min-width',
  'checkbox-button-padding',
  'checkbox-button-shape-border-radius',
  'checkbox-button-shape-left',
  'checkbox-button-shape-right',
  'checkbox-button-shape-size',
  'checkbox-button-shape-top',
  'checkbox-color-checked',
  'checkbox-horizontal-margin',
  'checkbox-icon-size',
  'checkbox-label-color',
  'checkbox-label-font-size',
  'checkbox-label-line-height',
  'checkbox-label-margin',
  'checkbox-opacity-disabled',
  'checkbox-unchecked-color'
] as const
export type WebCheckboxOwnToken = (typeof scopeTokenNames)[number]
export type WebCheckboxToken = WebBaseToken | WebCheckboxOwnToken
export type WebCheckboxTheme = Record<WebCheckboxToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCheckboxTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCheckboxTheme {
  const tokens = { ...base } as WebCheckboxTheme
  const assign = (key: WebCheckboxOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('checkbox-button-bg', overrides.checkboxButtonBg, tokens['filled-bottom'])
  assign('checkbox-button-bg-checked', overrides.checkboxButtonBgChecked, tokens['filled-oppo'])
  assign('checkbox-button-border-radius', overrides.checkboxButtonBorderRadius, tokens['radius-main'])
  assign('checkbox-button-border-width', overrides.checkboxButtonBorderWidth, tokens['stroke-main'])
  assign('checkbox-button-font-size', overrides.checkboxButtonFontSize, tokens['typography-body-size-main'])
  assign('checkbox-button-icon-color', overrides.checkboxButtonIconColor, tokens['icon-white'])
  assign('checkbox-button-icon-left', overrides.checkboxButtonIconLeft, tokens['n-4'])
  assign('checkbox-button-icon-right', overrides.checkboxButtonIconRight, tokens['n-4'])
  assign('checkbox-button-icon-size', overrides.checkboxButtonIconSize, tokens['n-10'])
  assign('checkbox-button-icon-top', overrides.checkboxButtonIconTop, 'calc(13 * ' + tokens['n-1'] + ')')
  assign('checkbox-button-line-height', overrides.checkboxButtonLineHeight, tokens['typography-body-line-height-size-main'])
  assign(
    'checkbox-button-margin',
    overrides.checkboxButtonMargin,
    tokens['spacing-zero'] + ' ' + tokens['spacing-extra-loose'] + ' ' + tokens['spacing-extra-loose'] + ' ' + tokens['spacing-zero']
  )
  assign('checkbox-button-max-width', overrides.checkboxButtonMaxWidth, 'calc(148 * ' + tokens['n-1'] + ')')
  assign('checkbox-button-min-width', overrides.checkboxButtonMinWidth, 'calc(74 * ' + tokens['n-1'] + ')')
  assign('checkbox-button-padding', overrides.checkboxButtonPadding, tokens['padding-extra-tight'] + ' ' + tokens['padding-extra-loose'])
  assign('checkbox-button-shape-border-radius', overrides.checkboxButtonShapeBorderRadius, tokens['radius-full'])
  assign('checkbox-button-shape-left', overrides.checkboxButtonShapeLeft, 'calc(-1 * ' + tokens['n-9'] + ')')
  assign('checkbox-button-shape-right', overrides.checkboxButtonShapeRight, 'calc(-1 * ' + tokens['n-9'] + ')')
  assign('checkbox-button-shape-size', overrides.checkboxButtonShapeSize, tokens['n-26'])
  assign('checkbox-button-shape-top', overrides.checkboxButtonShapeTop, 'calc(-1 * ' + tokens['n-11'] + ')')
  assign('checkbox-color-checked', overrides.checkboxColorChecked, tokens['primary-6'])
  assign(
    'checkbox-horizontal-margin',
    overrides.checkboxHorizontalMargin,
    tokens['spacing-zero'] + ' ' + tokens['spacing-extra-loose'] + ' ' + tokens['spacing-zero'] + ' ' + tokens['spacing-zero']
  )
  assign('checkbox-icon-size', overrides.checkboxIconSize, tokens['n-22'])
  assign('checkbox-label-color', overrides.checkboxLabelColor, tokens['text-main'])
  assign('checkbox-label-font-size', overrides.checkboxLabelFontSize, tokens['typography-body-size-main'])
  assign('checkbox-label-line-height', overrides.checkboxLabelLineHeight, tokens['typography-body-line-height-size-main'])
  assign('checkbox-label-margin', overrides.checkboxLabelMargin, tokens['spacing-tight'])
  assign('checkbox-opacity-disabled', overrides.checkboxOpacityDisabled, tokens['opacity-disabled'])
  assign('checkbox-unchecked-color', overrides.checkboxUncheckedColor, tokens['coolgrey-3'])
  return tokens
}
