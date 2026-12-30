// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'notice-bar-danger-bg',
  'notice-bar-danger-color',
  'notice-bar-font-size',
  'notice-bar-info-bg',
  'notice-bar-info-color',
  'notice-bar-line-height',
  'notice-bar-padding',
  'notice-bar-prefix-margin-right',
  'notice-bar-prefix-size',
  'notice-bar-radius',
  'notice-bar-suffix-color',
  'notice-bar-suffix-margin-left',
  'notice-bar-suffix-size',
  'notice-bar-warning-bg',
  'notice-bar-warning-color'
] as const
export type WebNoticeBarOwnToken = (typeof scopeTokenNames)[number]
export type WebNoticeBarToken = WebBaseToken | WebNoticeBarOwnToken
export type WebNoticeBarTheme = Record<WebNoticeBarToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebNoticeBarTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebNoticeBarTheme {
  const tokens = { ...base } as WebNoticeBarTheme
  const assign = (key: WebNoticeBarOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('notice-bar-danger-bg', overrides.noticeBarDangerBg, tokens['danger-surface'])
  assign('notice-bar-danger-color', overrides.noticeBarDangerColor, tokens['danger-main'])
  assign('notice-bar-font-size', overrides.noticeBarFontSize, tokens['typography-body-size-main'])
  assign('notice-bar-info-bg', overrides.noticeBarInfoBg, tokens['primary-1'])
  assign('notice-bar-info-color', overrides.noticeBarInfoColor, tokens['primary-6'])
  assign('notice-bar-line-height', overrides.noticeBarLineHeight, tokens['typography-body-line-height-size-main'])
  assign('notice-bar-padding', overrides.noticeBarPadding, tokens['padding-main'] + ' ' + tokens['padding-loose'])
  assign('notice-bar-prefix-margin-right', overrides.noticeBarPrefixMarginRight, tokens['spacing-tight'])
  assign('notice-bar-prefix-size', overrides.noticeBarPrefixSize, tokens['n-20'])
  assign('notice-bar-radius', overrides.noticeBarRadius, tokens['radius-zero'])
  assign('notice-bar-suffix-color', overrides.noticeBarSuffixColor, 'inherit')
  assign('notice-bar-suffix-margin-left', overrides.noticeBarSuffixMarginLeft, tokens['spacing-tight'])
  assign('notice-bar-suffix-size', overrides.noticeBarSuffixSize, tokens['n-20'])
  assign('notice-bar-warning-bg', overrides.noticeBarWarningBg, tokens['warning-surface'])
  assign('notice-bar-warning-color', overrides.noticeBarWarningColor, tokens['warning-main'])
  return tokens
}
