// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'swiper-nav-btn-bg',
  'swiper-nav-btn-border-radius',
  'swiper-nav-btn-color',
  'swiper-nav-btn-icon-size',
  'swiper-nav-btn-size',
  'swiper-nav-btn-spacing',
  'swiper-nav-dot-border-radius',
  'swiper-nav-dot-color',
  'swiper-nav-dot-color-active',
  'swiper-nav-dot-margin',
  'swiper-nav-dot-size',
  'swiper-nav-dots-bar-width-active',
  'swiper-nav-fraction-bg',
  'swiper-nav-fraction-border-radius',
  'swiper-nav-fraction-color',
  'swiper-nav-fraction-font-size',
  'swiper-nav-fraction-line-height',
  'swiper-nav-fraction-padding',
  'swiper-nav-spacing'
] as const
export type WebSwiperNavOwnToken = (typeof scopeTokenNames)[number]
export type WebSwiperNavToken = WebBaseToken | WebSwiperNavOwnToken
export type WebSwiperNavTheme = Record<WebSwiperNavToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSwiperNavTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSwiperNavTheme {
  const tokens = { ...base } as WebSwiperNavTheme
  const assign = (key: WebSwiperNavOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('swiper-nav-btn-bg', overrides.swiperNavBtnBg, tokens['opacfilled-main-cover'])
  assign('swiper-nav-btn-border-radius', overrides.swiperNavBtnBorderRadius, tokens['radius-full'])
  assign('swiper-nav-btn-color', overrides.swiperNavBtnColor, tokens['icon-white'])
  assign('swiper-nav-btn-icon-size', overrides.swiperNavBtnIconSize, tokens['n-16'])
  assign('swiper-nav-btn-size', overrides.swiperNavBtnSize, tokens['n-24'])
  assign('swiper-nav-btn-spacing', overrides.swiperNavBtnSpacing, tokens['spacing-loose'])
  assign('swiper-nav-dot-border-radius', overrides.swiperNavDotBorderRadius, tokens['radius-full'])
  assign('swiper-nav-dot-color', overrides.swiperNavDotColor, tokens['filled-extra-strong'])
  assign('swiper-nav-dot-color-active', overrides.swiperNavDotColorActive, tokens['icon-white'])
  assign('swiper-nav-dot-margin', overrides.swiperNavDotMargin, tokens['spacing-super-tight'])
  assign('swiper-nav-dot-size', overrides.swiperNavDotSize, tokens['n-6'])
  assign('swiper-nav-dots-bar-width-active', overrides.swiperNavDotsBarWidthActive, tokens['n-15'])
  assign('swiper-nav-fraction-bg', overrides.swiperNavFractionBg, tokens['opacfilled-main-cover'])
  assign('swiper-nav-fraction-border-radius', overrides.swiperNavFractionBorderRadius, tokens['radius-main'])
  assign('swiper-nav-fraction-color', overrides.swiperNavFractionColor, tokens['icon-white'])
  assign('swiper-nav-fraction-font-size', overrides.swiperNavFractionFontSize, tokens['typography-label-size-large'])
  assign('swiper-nav-fraction-line-height', overrides.swiperNavFractionLineHeight, tokens['typography-label-line-height-size-large'])
  assign('swiper-nav-fraction-padding', overrides.swiperNavFractionPadding, tokens['padding-ultra-tight'] + ' ' + tokens['padding-extra-tight'])
  assign('swiper-nav-spacing', overrides.swiperNavSpacing, tokens['spacing-tight'])
  return tokens
}
