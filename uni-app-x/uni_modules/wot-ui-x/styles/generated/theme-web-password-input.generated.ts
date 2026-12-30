// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'password-input-bg',
  'password-input-border-color',
  'password-input-border-width',
  'password-input-cursor-color',
  'password-input-cursor-duration',
  'password-input-cursor-height',
  'password-input-cursor-width',
  'password-input-dot-color',
  'password-input-dot-radius',
  'password-input-dot-size',
  'password-input-error-info-color',
  'password-input-font-size',
  'password-input-height',
  'password-input-info-color',
  'password-input-info-font-size',
  'password-input-line-height',
  'password-input-margin',
  'password-input-radius',
  'password-input-text-color'
] as const
export type WebPasswordInputOwnToken = (typeof scopeTokenNames)[number]
export type WebPasswordInputToken = WebBaseToken | WebPasswordInputOwnToken
export type WebPasswordInputTheme = Record<WebPasswordInputToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebPasswordInputTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebPasswordInputTheme {
  const tokens = { ...base } as WebPasswordInputTheme
  const assign = (key: WebPasswordInputOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('password-input-bg', overrides.passwordInputBg, tokens['filled-oppo'])
  assign('password-input-border-color', overrides.passwordInputBorderColor, tokens['border-main'])
  assign('password-input-border-width', overrides.passwordInputBorderWidth, tokens['stroke-main'])
  assign('password-input-cursor-color', overrides.passwordInputCursorColor, tokens['text-main'])
  assign('password-input-cursor-duration', overrides.passwordInputCursorDuration, '1s')
  assign('password-input-cursor-height', overrides.passwordInputCursorHeight, '40%')
  assign('password-input-cursor-width', overrides.passwordInputCursorWidth, tokens['n-1'])
  assign('password-input-dot-color', overrides.passwordInputDotColor, tokens['text-main'])
  assign('password-input-dot-radius', overrides.passwordInputDotRadius, tokens['radius-full'])
  assign('password-input-dot-size', overrides.passwordInputDotSize, tokens['n-10'])
  assign('password-input-error-info-color', overrides.passwordInputErrorInfoColor, tokens['danger-main'])
  assign('password-input-font-size', overrides.passwordInputFontSize, tokens['typography-title-size-large'])
  assign('password-input-height', overrides.passwordInputHeight, tokens['n-50'])
  assign('password-input-info-color', overrides.passwordInputInfoColor, tokens['text-auxiliary'])
  assign('password-input-info-font-size', overrides.passwordInputInfoFontSize, tokens['typography-body-size-main'])
  assign('password-input-line-height', overrides.passwordInputLineHeight, tokens['typography-title-line-height-size-large'])
  assign('password-input-margin', overrides.passwordInputMargin, tokens['n-16'])
  assign('password-input-radius', overrides.passwordInputRadius, tokens['n-6'])
  assign('password-input-text-color', overrides.passwordInputTextColor, tokens['text-main'])
  return tokens
}
