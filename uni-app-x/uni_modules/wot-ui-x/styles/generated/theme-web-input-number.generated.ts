// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'input-number-action-bg',
  'input-number-action-border-radius',
  'input-number-action-border-radius-full',
  'input-number-action-color',
  'input-number-action-disabled-color',
  'input-number-action-divider-bg',
  'input-number-action-divider-split-bg',
  'input-number-action-divider-split-height',
  'input-number-action-divider-width',
  'input-number-action-primary-bg',
  'input-number-action-primary-color',
  'input-number-action-primary-sub-color',
  'input-number-action-size',
  'input-number-border-color',
  'input-number-disabled-opacity',
  'input-number-font-size',
  'input-number-icon-size',
  'input-number-icon-weight',
  'input-number-input-bg',
  'input-number-input-color',
  'input-number-input-height',
  'input-number-input-padding',
  'input-number-input-width'
] as const
export type WebInputNumberOwnToken = (typeof scopeTokenNames)[number]
export type WebInputNumberToken = WebBaseToken | WebInputNumberOwnToken
export type WebInputNumberTheme = Record<WebInputNumberToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebInputNumberTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebInputNumberTheme {
  const tokens = { ...base } as WebInputNumberTheme
  const assign = (key: WebInputNumberOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('input-number-action-bg', overrides.inputNumberActionBg, tokens['filled-bottom'])
  assign('input-number-action-border-radius', overrides.inputNumberActionBorderRadius, tokens['radius-main'])
  assign('input-number-action-border-radius-full', overrides.inputNumberActionBorderRadiusFull, tokens['radius-full'])
  assign('input-number-action-color', overrides.inputNumberActionColor, tokens['icon-secondary'])
  assign('input-number-action-disabled-color', overrides.inputNumberActionDisabledColor, tokens['icon-disabled'])
  assign('input-number-action-divider-bg', overrides.inputNumberActionDividerBg, tokens['filled-oppo'])
  assign('input-number-action-divider-split-bg', overrides.inputNumberActionDividerSplitBg, tokens['filled-strong'])
  assign('input-number-action-divider-split-height', overrides.inputNumberActionDividerSplitHeight, tokens['n-18'])
  assign('input-number-action-divider-width', overrides.inputNumberActionDividerWidth, tokens['stroke-main'])
  assign('input-number-action-primary-bg', overrides.inputNumberActionPrimaryBg, tokens['primary-6'])
  assign('input-number-action-primary-color', overrides.inputNumberActionPrimaryColor, tokens['icon-white'])
  assign('input-number-action-primary-sub-color', overrides.inputNumberActionPrimarySubColor, tokens['primary-6'])
  assign('input-number-action-size', overrides.inputNumberActionSize, tokens['n-28'])
  assign('input-number-border-color', overrides.inputNumberBorderColor, tokens['border-main'])
  assign('input-number-disabled-opacity', overrides.inputNumberDisabledOpacity, tokens['opacity-disabled'])
  assign('input-number-font-size', overrides.inputNumberFontSize, tokens['typography-label-size-large'])
  assign('input-number-icon-size', overrides.inputNumberIconSize, tokens['n-12'])
  assign('input-number-icon-weight', overrides.inputNumberIconWeight, tokens['n-3'])
  assign('input-number-input-bg', overrides.inputNumberInputBg, tokens['filled-bottom'])
  assign('input-number-input-color', overrides.inputNumberInputColor, tokens['text-main'])
  assign('input-number-input-height', overrides.inputNumberInputHeight, tokens['n-28'])
  assign('input-number-input-padding', overrides.inputNumberInputPadding, tokens['spacing-zero'] + ' ' + tokens['padding-tight'])
  assign('input-number-input-width', overrides.inputNumberInputWidth, tokens['n-36'])
  return tokens
}
