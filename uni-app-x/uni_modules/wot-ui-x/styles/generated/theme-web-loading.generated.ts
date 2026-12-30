// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'loading-color-main',
  'loading-size',
  'loading-spinner-animation-duration',
  'loading-spinner-dot-height',
  'loading-spinner-dot-radius',
  'loading-spinner-dot-width',
  'loading-spinner-dots-dot-radius',
  'loading-spinner-dots-dot-size',
  'loading-spinner-padding',
  'loading-text-font-size',
  'loading-text-line-height',
  'loading-text-spacing',
  'loading-wave-animation-duration',
  'loading-wave-bar-height',
  'loading-wave-bar-radius',
  'loading-wave-bar-width',
  'loading-wave-gap'
] as const
export type WebLoadingOwnToken = (typeof scopeTokenNames)[number]
export type WebLoadingToken = WebBaseToken | WebLoadingOwnToken
export type WebLoadingTheme = Record<WebLoadingToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebLoadingTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebLoadingTheme {
  const tokens = { ...base } as WebLoadingTheme
  const assign = (key: WebLoadingOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('loading-color-main', overrides.loadingColorMain, tokens['primary-6'])
  assign('loading-size', overrides.loadingSize, tokens['n-28'])
  assign('loading-spinner-animation-duration', overrides.loadingSpinnerAnimationDuration, '0.8s')
  assign('loading-spinner-dot-height', overrides.loadingSpinnerDotHeight, '25%')
  assign('loading-spinner-dot-radius', overrides.loadingSpinnerDotRadius, tokens['radius-full'])
  assign('loading-spinner-dot-width', overrides.loadingSpinnerDotWidth, '10%')
  assign('loading-spinner-dots-dot-radius', overrides.loadingSpinnerDotsDotRadius, tokens['radius-full'])
  assign('loading-spinner-dots-dot-size', overrides.loadingSpinnerDotsDotSize, '20%')
  assign('loading-spinner-padding', overrides.loadingSpinnerPadding, tokens['padding-ultra-tight'])
  assign('loading-text-font-size', overrides.loadingTextFontSize, tokens['typography-body-size-main'])
  assign('loading-text-line-height', overrides.loadingTextLineHeight, tokens['typography-body-line-height-size-main'])
  assign('loading-text-spacing', overrides.loadingTextSpacing, tokens['spacing-extra-tight'])
  assign('loading-wave-animation-duration', overrides.loadingWaveAnimationDuration, '834ms')
  assign('loading-wave-bar-height', overrides.loadingWaveBarHeight, '83.333333%')
  assign('loading-wave-bar-radius', overrides.loadingWaveBarRadius, tokens['radius-full'])
  assign('loading-wave-bar-width', overrides.loadingWaveBarWidth, '12.5%')
  assign('loading-wave-gap', overrides.loadingWaveGap, '6.25%')
  return tokens
}
