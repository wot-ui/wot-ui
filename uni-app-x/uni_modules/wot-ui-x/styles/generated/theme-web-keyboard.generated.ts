// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'keyboard-bg',
  'keyboard-close-color',
  'keyboard-close-font-size',
  'keyboard-close-opacity-hover',
  'keyboard-close-padding',
  'keyboard-color',
  'keyboard-header-height',
  'keyboard-key-bg',
  'keyboard-key-bg-active',
  'keyboard-key-car-font-size',
  'keyboard-key-car-line-height',
  'keyboard-key-delete-font-size',
  'keyboard-key-delete-font-weight',
  'keyboard-key-delete-line-height',
  'keyboard-key-font-size',
  'keyboard-key-font-weight',
  'keyboard-key-height',
  'keyboard-key-icon-size',
  'keyboard-key-line-height',
  'keyboard-key-padding',
  'keyboard-key-primary-bg',
  'keyboard-key-primary-bg-active',
  'keyboard-key-primary-color',
  'keyboard-key-radius',
  'keyboard-padding',
  'keyboard-title-color',
  'keyboard-title-font-size'
] as const
export type WebKeyboardOwnToken = (typeof scopeTokenNames)[number]
export type WebKeyboardToken = WebBaseToken | WebKeyboardOwnToken
export type WebKeyboardTheme = Record<WebKeyboardToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebKeyboardTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebKeyboardTheme {
  const tokens = { ...base } as WebKeyboardTheme
  const assign = (key: WebKeyboardOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('keyboard-bg', overrides.keyboardBg, tokens['filled-content'])
  assign('keyboard-close-color', overrides.keyboardCloseColor, tokens['primary-6'])
  assign('keyboard-close-font-size', overrides.keyboardCloseFontSize, tokens['typography-body-size-main'])
  assign('keyboard-close-opacity-hover', overrides.keyboardCloseOpacityHover, tokens['opacity-dimmer'])
  assign('keyboard-close-padding', overrides.keyboardClosePadding, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
  assign('keyboard-color', overrides.keyboardColor, tokens['text-main'])
  assign('keyboard-header-height', overrides.keyboardHeaderHeight, tokens['n-40'])
  assign('keyboard-key-bg', overrides.keyboardKeyBg, tokens['filled-oppo'])
  assign('keyboard-key-bg-active', overrides.keyboardKeyBgActive, tokens['filled-strong'])
  assign('keyboard-key-car-font-size', overrides.keyboardKeyCarFontSize, tokens['typography-title-size-main'])
  assign('keyboard-key-car-line-height', overrides.keyboardKeyCarLineHeight, tokens['typography-title-line-height-size-main'])
  assign('keyboard-key-delete-font-size', overrides.keyboardKeyDeleteFontSize, tokens['typography-title-size-main'])
  assign('keyboard-key-delete-font-weight', overrides.keyboardKeyDeleteFontWeight, tokens['font-weight-medium'])
  assign('keyboard-key-delete-line-height', overrides.keyboardKeyDeleteLineHeight, tokens['typography-title-line-height-size-main'])
  assign('keyboard-key-font-size', overrides.keyboardKeyFontSize, tokens['typography-title-size-extra-large'])
  assign('keyboard-key-font-weight', overrides.keyboardKeyFontWeight, tokens['font-weight-medium'])
  assign('keyboard-key-height', overrides.keyboardKeyHeight, tokens['n-48'])
  assign('keyboard-key-icon-size', overrides.keyboardKeyIconSize, tokens['n-22'])
  assign('keyboard-key-line-height', overrides.keyboardKeyLineHeight, tokens['typography-title-line-height-size-extra-large'])
  assign('keyboard-key-padding', overrides.keyboardKeyPadding, tokens['padding-tight'])
  assign('keyboard-key-primary-bg', overrides.keyboardKeyPrimaryBg, tokens['primary-6'])
  assign('keyboard-key-primary-bg-active', overrides.keyboardKeyPrimaryBgActive, tokens['primary-7'])
  assign('keyboard-key-primary-color', overrides.keyboardKeyPrimaryColor, tokens['base-white'])
  assign('keyboard-key-radius', overrides.keyboardKeyRadius, tokens['radius-main'])
  assign('keyboard-padding', overrides.keyboardPadding, tokens['padding-tight'])
  assign('keyboard-title-color', overrides.keyboardTitleColor, tokens['text-secondary'])
  assign('keyboard-title-font-size', overrides.keyboardTitleFontSize, tokens['typography-body-size-main'])
  return tokens
}
