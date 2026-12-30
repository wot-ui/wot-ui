// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'toast-bg',
  'toast-border-radius',
  'toast-color',
  'toast-font-size',
  'toast-icon-margin-bottom',
  'toast-icon-size',
  'toast-line-height',
  'toast-loading-padding',
  'toast-max-width',
  'toast-msg-margin-left',
  'toast-padding'
] as const
export type WebToastOwnToken = (typeof scopeTokenNames)[number]
export type WebToastToken = WebBaseToken | WebToastOwnToken
export type WebToastTheme = Record<WebToastToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebToastTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebToastTheme {
  const tokens = { ...base } as WebToastTheme
  const assign = (key: WebToastOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('toast-bg', overrides.toastBg, tokens['opacfilled-tooltip-toast-cover'])
  assign('toast-border-radius', overrides.toastBorderRadius, tokens['radius-large'])
  assign('toast-color', overrides.toastColor, tokens['text-white'])
  assign('toast-font-size', overrides.toastFontSize, tokens['typography-body-size-extra-large'])
  assign('toast-icon-margin-bottom', overrides.toastIconMarginBottom, tokens['spacing-extra-tight'])
  assign('toast-icon-size', overrides.toastIconSize, tokens['n-24'])
  assign('toast-line-height', overrides.toastLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('toast-loading-padding', overrides.toastLoadingPadding, tokens['padding-main'])
  assign('toast-max-width', overrides.toastMaxWidth, '300px')
  assign('toast-msg-margin-left', overrides.toastMsgMarginLeft, tokens['spacing-tight'])
  assign('toast-padding', overrides.toastPadding, tokens['padding-extra-loose'])
  return tokens
}
