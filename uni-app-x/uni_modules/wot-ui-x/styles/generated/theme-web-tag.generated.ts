// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'tag-color',
  'tag-cyan-bg',
  'tag-cyan-color',
  'tag-cyan-light-bg',
  'tag-danger-bg',
  'tag-danger-color',
  'tag-danger-light-bg',
  'tag-default-font-size',
  'tag-default-icon-size',
  'tag-default-line-height',
  'tag-default-padding',
  'tag-default-round-padding',
  'tag-extra-large-font-size',
  'tag-extra-large-icon-size',
  'tag-extra-large-line-height',
  'tag-extra-large-padding',
  'tag-extra-large-round-padding',
  'tag-font-size',
  'tag-icon-spacing',
  'tag-info-bg',
  'tag-info-color',
  'tag-info-light-bg',
  'tag-input-width',
  'tag-large-font-size',
  'tag-large-icon-size',
  'tag-large-line-height',
  'tag-large-padding',
  'tag-large-round-padding',
  'tag-lightblue-bg',
  'tag-lightblue-color',
  'tag-lightblue-light-bg',
  'tag-mark-radius',
  'tag-medium-font-size',
  'tag-medium-icon-size',
  'tag-medium-line-height',
  'tag-medium-padding',
  'tag-medium-round-padding',
  'tag-pink-bg',
  'tag-pink-color',
  'tag-pink-light-bg',
  'tag-primary-bg',
  'tag-primary-color',
  'tag-primary-light-bg',
  'tag-purple-bg',
  'tag-purple-color',
  'tag-purple-light-bg',
  'tag-radius',
  'tag-round-radius',
  'tag-small-font-size',
  'tag-small-icon-size',
  'tag-small-line-height',
  'tag-small-padding',
  'tag-small-round-padding',
  'tag-success-bg',
  'tag-success-color',
  'tag-success-light-bg',
  'tag-volcano-bg',
  'tag-volcano-color',
  'tag-volcano-light-bg',
  'tag-warning-bg',
  'tag-warning-color',
  'tag-warning-light-bg'
] as const
export type WebTagOwnToken = (typeof scopeTokenNames)[number]
export type WebTagToken = WebBaseToken | WebTagOwnToken
export type WebTagTheme = Record<WebTagToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTagTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTagTheme {
  const tokens = { ...base } as WebTagTheme
  const assign = (key: WebTagOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('tag-color', overrides.tagColor, tokens['text-white'])
  assign('tag-cyan-bg', overrides.tagCyanBg, tokens['cyan-6'])
  assign('tag-cyan-color', overrides.tagCyanColor, tokens['cyan-6'])
  assign('tag-cyan-light-bg', overrides.tagCyanLightBg, tokens['cyan-1'])
  assign('tag-danger-bg', overrides.tagDangerBg, tokens['danger-main'])
  assign('tag-danger-color', overrides.tagDangerColor, tokens['danger-main'])
  assign('tag-danger-light-bg', overrides.tagDangerLightBg, tokens['danger-surface'])
  assign('tag-default-font-size', overrides.tagDefaultFontSize, tokens['typography-label-size-main'])
  assign('tag-default-icon-size', overrides.tagDefaultIconSize, tokens['n-12'])
  assign('tag-default-line-height', overrides.tagDefaultLineHeight, tokens['typography-label-line-height-size-main'])
  assign('tag-default-padding', overrides.tagDefaultPadding, tokens['n-3'] + ' ' + tokens['padding-extra-tight'])
  assign('tag-default-round-padding', overrides.tagDefaultRoundPadding, tokens['n-3'] + ' ' + tokens['padding-loose'])
  assign('tag-extra-large-font-size', overrides.tagExtraLargeFontSize, tokens['typography-body-size-main'])
  assign('tag-extra-large-icon-size', overrides.tagExtraLargeIconSize, tokens['n-12'])
  assign('tag-extra-large-line-height', overrides.tagExtraLargeLineHeight, tokens['typography-body-line-height-size-main'])
  assign('tag-extra-large-padding', overrides.tagExtraLargePadding, tokens['n-3'] + ' ' + tokens['padding-extra-tight'])
  assign('tag-extra-large-round-padding', overrides.tagExtraLargeRoundPadding, tokens['n-3'] + ' ' + tokens['padding-loose'])
  assign('tag-font-size', overrides.tagFontSize, tokens['typography-label-size-main'])
  assign('tag-icon-spacing', overrides.tagIconSpacing, tokens['spacing-ultra-tight'])
  assign('tag-info-bg', overrides.tagInfoBg, tokens['text-auxiliary'])
  assign('tag-info-color', overrides.tagInfoColor, tokens['text-secondary'])
  assign('tag-info-light-bg', overrides.tagInfoLightBg, tokens['filled-content'])
  assign('tag-input-width', overrides.tagInputWidth, tokens['n-64'])
  assign('tag-large-font-size', overrides.tagLargeFontSize, tokens['typography-label-size-large'])
  assign('tag-large-icon-size', overrides.tagLargeIconSize, tokens['n-12'])
  assign('tag-large-line-height', overrides.tagLargeLineHeight, tokens['typography-label-line-height-size-large'])
  assign('tag-large-padding', overrides.tagLargePadding, tokens['n-3'] + ' ' + tokens['padding-extra-tight'])
  assign('tag-large-round-padding', overrides.tagLargeRoundPadding, tokens['n-3'] + ' ' + tokens['padding-loose'])
  assign('tag-lightblue-bg', overrides.tagLightblueBg, tokens['lightblue-6'])
  assign('tag-lightblue-color', overrides.tagLightblueColor, tokens['lightblue-6'])
  assign('tag-lightblue-light-bg', overrides.tagLightblueLightBg, tokens['lightblue-1'])
  assign('tag-mark-radius', overrides.tagMarkRadius, tokens['radius-large'] + ' ' + tokens['radius-main'])
  assign('tag-medium-font-size', overrides.tagMediumFontSize, tokens['typography-label-size-main'])
  assign('tag-medium-icon-size', overrides.tagMediumIconSize, tokens['n-10'])
  assign('tag-medium-line-height', overrides.tagMediumLineHeight, tokens['typography-label-line-height-size-main'])
  assign('tag-medium-padding', overrides.tagMediumPadding, tokens['n-1'] + ' ' + tokens['padding-super-tight'])
  assign('tag-medium-round-padding', overrides.tagMediumRoundPadding, tokens['n-1'] + ' ' + tokens['padding-tight'])
  assign('tag-pink-bg', overrides.tagPinkBg, tokens['pink-6'])
  assign('tag-pink-color', overrides.tagPinkColor, tokens['pink-6'])
  assign('tag-pink-light-bg', overrides.tagPinkLightBg, tokens['pink-1'])
  assign('tag-primary-bg', overrides.tagPrimaryBg, tokens['primary-6'])
  assign('tag-primary-color', overrides.tagPrimaryColor, tokens['primary-6'])
  assign('tag-primary-light-bg', overrides.tagPrimaryLightBg, tokens['primary-1'])
  assign('tag-purple-bg', overrides.tagPurpleBg, tokens['purple-6'])
  assign('tag-purple-color', overrides.tagPurpleColor, tokens['purple-6'])
  assign('tag-purple-light-bg', overrides.tagPurpleLightBg, tokens['purple-1'])
  assign('tag-radius', overrides.tagRadius, tokens['radius-small'])
  assign('tag-round-radius', overrides.tagRoundRadius, tokens['radius-full'])
  assign('tag-small-font-size', overrides.tagSmallFontSize, tokens['typography-label-size-small'])
  assign('tag-small-icon-size', overrides.tagSmallIconSize, tokens['n-10'])
  assign('tag-small-line-height', overrides.tagSmallLineHeight, tokens['typography-label-line-height-size-small'])
  assign('tag-small-padding', overrides.tagSmallPadding, tokens['padding-zero'] + ' ' + tokens['padding-super-tight'])
  assign('tag-small-round-padding', overrides.tagSmallRoundPadding, tokens['padding-zero'] + ' ' + tokens['padding-tight'])
  assign('tag-success-bg', overrides.tagSuccessBg, tokens['success-main'])
  assign('tag-success-color', overrides.tagSuccessColor, tokens['success-main'])
  assign('tag-success-light-bg', overrides.tagSuccessLightBg, tokens['success-surface'])
  assign('tag-volcano-bg', overrides.tagVolcanoBg, tokens['volcano-6'])
  assign('tag-volcano-color', overrides.tagVolcanoColor, tokens['volcano-6'])
  assign('tag-volcano-light-bg', overrides.tagVolcanoLightBg, tokens['volcano-1'])
  assign('tag-warning-bg', overrides.tagWarningBg, tokens['warning-main'])
  assign('tag-warning-color', overrides.tagWarningColor, tokens['warning-main'])
  assign('tag-warning-light-bg', overrides.tagWarningLightBg, tokens['warning-surface'])
  return tokens
}
