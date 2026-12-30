// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'card-bg',
  'card-content-border-color',
  'card-content-color',
  'card-content-font-size',
  'card-content-line-height',
  'card-content-padding',
  'card-footer-border-color',
  'card-footer-padding',
  'card-margin-bottom',
  'card-margin-horizontal',
  'card-radius',
  'card-shadow',
  'card-title-color',
  'card-title-font-size',
  'card-title-font-weight',
  'card-title-line-height',
  'card-title-padding',
  'card-transition'
] as const
export type WebCardOwnToken = (typeof scopeTokenNames)[number]
export type WebCardToken = WebBaseToken | WebCardOwnToken
export type WebCardTheme = Record<WebCardToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCardTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCardTheme {
  const tokens = { ...base } as WebCardTheme
  const assign = (key: WebCardOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('card-bg', overrides.cardBg, tokens['filled-oppo'])
  assign('card-content-border-color', overrides.cardContentBorderColor, tokens['border-main'])
  assign('card-content-color', overrides.cardContentColor, tokens['text-secondary'])
  assign('card-content-font-size', overrides.cardContentFontSize, tokens['typography-body-size-main'])
  assign('card-content-line-height', overrides.cardContentLineHeight, tokens['typography-body-line-height-size-main'])
  assign('card-content-padding', overrides.cardContentPadding, tokens['padding-main'] + ' ' + tokens['padding-loose'])
  assign('card-footer-border-color', overrides.cardFooterBorderColor, tokens['border-main'])
  assign('card-footer-padding', overrides.cardFooterPadding, tokens['padding-tight'] + ' ' + tokens['padding-loose'])
  assign('card-margin-bottom', overrides.cardMarginBottom, tokens['spacing-extra-loose'])
  assign('card-margin-horizontal', overrides.cardMarginHorizontal, tokens['spacing-extra-loose'])
  assign('card-radius', overrides.cardRadius, tokens['radius-large'])
  assign('card-shadow', overrides.cardShadow, tokens['n-0'] + ' ' + tokens['n-2'] + ' ' + tokens['n-8'] + ' ' + tokens['opac-2_04'])
  assign('card-title-color', overrides.cardTitleColor, tokens['text-main'])
  assign('card-title-font-size', overrides.cardTitleFontSize, tokens['typography-title-size-main'])
  assign('card-title-font-weight', overrides.cardTitleFontWeight, tokens['font-weight-medium'])
  assign('card-title-line-height', overrides.cardTitleLineHeight, tokens['typography-body-line-height-size-main'])
  assign('card-title-padding', overrides.cardTitlePadding, tokens['padding-loose'] + ' ' + tokens['padding-extra-loose'])
  assign('card-transition', overrides.cardTransition, 'box-shadow 0.3s ease')
  return tokens
}
