// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'input-bg',
  'input-count-color',
  'input-count-font-size',
  'input-count-line-height',
  'input-count-margin',
  'input-disabled-color',
  'input-error-color',
  'input-icon-color',
  'input-icon-font-size',
  'input-icon-margin',
  'input-inner-color',
  'input-inner-font-size',
  'input-inner-height',
  'input-inner-placeholder-color',
  'input-padding'
] as const
export type WebInputOwnToken = (typeof scopeTokenNames)[number]
export type WebInputToken = WebBaseToken | WebInputOwnToken
export type WebInputTheme = Record<WebInputToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebInputTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebInputTheme {
  const tokens = { ...base } as WebInputTheme
  const assign = (key: WebInputOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('input-bg', overrides.inputBg, tokens['filled-oppo'])
  assign('input-count-color', overrides.inputCountColor, tokens['text-auxiliary'])
  assign('input-count-font-size', overrides.inputCountFontSize, tokens['typography-body-size-main'])
  assign('input-count-line-height', overrides.inputCountLineHeight, tokens['typography-body-line-height-size-main'])
  assign('input-count-margin', overrides.inputCountMargin, tokens['spacing-extra-loose'])
  assign('input-disabled-color', overrides.inputDisabledColor, tokens['text-disabled'])
  assign('input-error-color', overrides.inputErrorColor, tokens['danger-main'])
  assign('input-icon-color', overrides.inputIconColor, tokens['icon-secondary'])
  assign('input-icon-font-size', overrides.inputIconFontSize, tokens['n-18'])
  assign('input-icon-margin', overrides.inputIconMargin, tokens['spacing-tight'])
  assign('input-inner-color', overrides.inputInnerColor, tokens['text-main'])
  assign('input-inner-font-size', overrides.inputInnerFontSize, tokens['typography-body-size-main'])
  assign('input-inner-height', overrides.inputInnerHeight, tokens['n-20'])
  assign('input-inner-placeholder-color', overrides.inputInnerPlaceholderColor, tokens['text-placeholder'])
  assign('input-padding', overrides.inputPadding, tokens['padding-loose'] + ' ' + tokens['padding-loose'])
  return tokens
}
