// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'img-border-radius',
  'img-error-bg',
  'img-error-color',
  'img-error-font-size',
  'img-error-icon-color',
  'img-error-icon-size',
  'img-loading-bg',
  'img-loading-color',
  'img-loading-font-size',
  'img-loading-icon-color',
  'img-loading-icon-size'
] as const
export type WebImgOwnToken = (typeof scopeTokenNames)[number]
export type WebImgToken = WebBaseToken | WebImgOwnToken
export type WebImgTheme = Record<WebImgToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebImgTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebImgTheme {
  const tokens = { ...base } as WebImgTheme
  const assign = (key: WebImgOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('img-border-radius', overrides.imgBorderRadius, tokens['radius-full'])
  assign('img-error-bg', overrides.imgErrorBg, tokens['filled-bottom'])
  assign('img-error-color', overrides.imgErrorColor, tokens['text-placeholder'])
  assign('img-error-font-size', overrides.imgErrorFontSize, tokens['typography-body-size-main'])
  assign('img-error-icon-color', overrides.imgErrorIconColor, tokens['text-placeholder'])
  assign('img-error-icon-size', overrides.imgErrorIconSize, tokens['n-32'])
  assign('img-loading-bg', overrides.imgLoadingBg, tokens['filled-bottom'])
  assign('img-loading-color', overrides.imgLoadingColor, tokens['text-placeholder'])
  assign('img-loading-font-size', overrides.imgLoadingFontSize, tokens['typography-body-size-main'])
  assign('img-loading-icon-color', overrides.imgLoadingIconColor, tokens['text-placeholder'])
  assign('img-loading-icon-size', overrides.imgLoadingIconSize, tokens['n-32'])
  return tokens
}
