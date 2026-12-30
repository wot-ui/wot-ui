// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'swiper-border-radius',
  'swiper-item-padding',
  'swiper-item-text-color',
  'swiper-item-text-font-size',
  'swiper-item-text-spacing'
] as const
export type WebSwiperOwnToken = (typeof scopeTokenNames)[number]
export type WebSwiperToken = WebBaseToken | WebSwiperOwnToken
export type WebSwiperTheme = Record<WebSwiperToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSwiperTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSwiperTheme {
  const tokens = { ...base } as WebSwiperTheme
  const assign = (key: WebSwiperOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('swiper-border-radius', overrides.swiperBorderRadius, tokens['radius-zero'])
  assign('swiper-item-padding', overrides.swiperItemPadding, tokens['padding-zero'])
  assign('swiper-item-text-color', overrides.swiperItemTextColor, tokens['text-white'])
  assign('swiper-item-text-font-size', overrides.swiperItemTextFontSize, tokens['typography-body-size-extra-large'])
  assign('swiper-item-text-spacing', overrides.swiperItemTextSpacing, tokens['spacing-loose'])
  return tokens
}
