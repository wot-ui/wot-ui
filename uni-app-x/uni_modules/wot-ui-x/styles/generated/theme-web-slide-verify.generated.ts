// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'slide-verify-bg',
  'slide-verify-button-bg',
  'slide-verify-button-border-color',
  'slide-verify-button-color',
  'slide-verify-button-shadow',
  'slide-verify-button-size',
  'slide-verify-button-success-color',
  'slide-verify-disabled-opacity',
  'slide-verify-height',
  'slide-verify-radius',
  'slide-verify-success-icon-size',
  'slide-verify-success-text-color',
  'slide-verify-text-color',
  'slide-verify-text-font-size',
  'slide-verify-text-line-height',
  'slide-verify-track-bg',
  'slide-verify-width'
] as const
export type WebSlideVerifyOwnToken = (typeof scopeTokenNames)[number]
export type WebSlideVerifyToken = WebBaseToken | WebSlideVerifyOwnToken
export type WebSlideVerifyTheme = Record<WebSlideVerifyToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSlideVerifyTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSlideVerifyTheme {
  const tokens = { ...base } as WebSlideVerifyTheme
  const assign = (key: WebSlideVerifyOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('slide-verify-bg', overrides.slideVerifyBg, tokens['filled-bottom'])
  assign('slide-verify-button-bg', overrides.slideVerifyButtonBg, tokens['filled-oppo'])
  assign('slide-verify-button-border-color', overrides.slideVerifyButtonBorderColor, tokens['border-light'])
  assign('slide-verify-button-color', overrides.slideVerifyButtonColor, tokens['icon-secondary'])
  assign(
    'slide-verify-button-shadow',
    overrides.slideVerifyButtonShadow,
    tokens['n-0'] + ' ' + tokens['n-2'] + ' ' + tokens['n-8'] + ' ' + tokens['opac-4_15']
  )
  assign('slide-verify-height', overrides.slideVerifyHeight, tokens['n-40'])
  assign('slide-verify-button-size', overrides.slideVerifyButtonSize, tokens['slide-verify-height'])
  assign('slide-verify-button-success-color', overrides.slideVerifyButtonSuccessColor, tokens['success-main'])
  assign('slide-verify-disabled-opacity', overrides.slideVerifyDisabledOpacity, tokens['opacity-disabled'])
  assign('slide-verify-radius', overrides.slideVerifyRadius, tokens['radius-large'])
  assign('slide-verify-success-icon-size', overrides.slideVerifySuccessIconSize, tokens['n-20'])
  assign('slide-verify-success-text-color', overrides.slideVerifySuccessTextColor, tokens['text-white'])
  assign('slide-verify-text-color', overrides.slideVerifyTextColor, tokens['text-main'])
  assign('slide-verify-text-font-size', overrides.slideVerifyTextFontSize, tokens['typography-label-size-main'])
  assign('slide-verify-text-line-height', overrides.slideVerifyTextLineHeight, tokens['typography-label-line-height-size-main'])
  assign('slide-verify-track-bg', overrides.slideVerifyTrackBg, tokens['success-main'])
  assign('slide-verify-width', overrides.slideVerifyWidth, '100%')
  return tokens
}
