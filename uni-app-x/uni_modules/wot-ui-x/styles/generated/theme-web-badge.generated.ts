// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'badge-border-color',
  'badge-border-radius',
  'badge-bubble-border-radius',
  'badge-color',
  'badge-danger-bg',
  'badge-dot-size',
  'badge-font-size',
  'badge-font-weight',
  'badge-height',
  'badge-info-bg',
  'badge-info-color',
  'badge-line-height',
  'badge-min-width',
  'badge-padding',
  'badge-primary-bg',
  'badge-square-border-radius',
  'badge-success-bg',
  'badge-transform',
  'badge-warning-bg'
] as const
export type WebBadgeOwnToken = (typeof scopeTokenNames)[number]
export type WebBadgeToken = WebBaseToken | WebBadgeOwnToken
export type WebBadgeTheme = Record<WebBadgeToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebBadgeTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebBadgeTheme {
  const tokens = { ...base } as WebBadgeTheme
  const assign = (key: WebBadgeOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('badge-border-color', overrides.badgeBorderColor, tokens['border-white'])
  assign('badge-border-radius', overrides.badgeBorderRadius, tokens['radius-full'])
  assign(
    'badge-bubble-border-radius',
    overrides.badgeBubbleBorderRadius,
    tokens['radius-large'] + ' ' + tokens['radius-large'] + ' ' + tokens['radius-large'] + ' ' + tokens['radius-zero']
  )
  assign('badge-color', overrides.badgeColor, tokens['text-white'])
  assign('badge-danger-bg', overrides.badgeDangerBg, tokens['danger-main'])
  assign('badge-dot-size', overrides.badgeDotSize, tokens['n-6'])
  assign('badge-font-size', overrides.badgeFontSize, tokens['typography-label-size-extra-small'])
  assign('badge-font-weight', overrides.badgeFontWeight, tokens['font-weight-medium'])
  assign('badge-height', overrides.badgeHeight, tokens['n-16'])
  assign('badge-info-bg', overrides.badgeInfoBg, tokens['filled-content'])
  assign('badge-info-color', overrides.badgeInfoColor, tokens['text-secondary'])
  assign('badge-line-height', overrides.badgeLineHeight, tokens['typography-label-line-height-size-extra-small'])
  assign('badge-min-width', overrides.badgeMinWidth, tokens['n-16'])
  assign('badge-padding', overrides.badgePadding, tokens['padding-zero'] + ' ' + tokens['padding-super-tight'])
  assign('badge-primary-bg', overrides.badgePrimaryBg, tokens['primary-6'])
  assign('badge-square-border-radius', overrides.badgeSquareBorderRadius, tokens['radius-main'])
  assign('badge-success-bg', overrides.badgeSuccessBg, tokens['success-main'])
  assign('badge-transform', overrides.badgeTransform, 'translateY(-50%) translateX(50%)')
  assign('badge-warning-bg', overrides.badgeWarningBg, tokens['warning-main'])
  return tokens
}
