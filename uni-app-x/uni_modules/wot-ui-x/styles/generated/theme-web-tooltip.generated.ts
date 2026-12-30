// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'tooltip-arrow-box-shadow',
  'tooltip-arrow-size',
  'tooltip-bg',
  'tooltip-box-shadow',
  'tooltip-close-icon-color',
  'tooltip-close-icon-padding',
  'tooltip-close-icon-size',
  'tooltip-color',
  'tooltip-font-size',
  'tooltip-line-height',
  'tooltip-padding',
  'tooltip-radius',
  'tooltip-z-index'
] as const
export type WebTooltipOwnToken = (typeof scopeTokenNames)[number]
export type WebTooltipToken = WebBaseToken | WebTooltipOwnToken
export type WebTooltipTheme = Record<WebTooltipToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTooltipTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTooltipTheme {
  const tokens = { ...base } as WebTooltipTheme
  const assign = (key: WebTooltipOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign(
    'tooltip-arrow-box-shadow',
    overrides.tooltipArrowBoxShadow,
    '0 12px 48px 16px rgba(39, 43, 59, 0.03), 0 9px 28px 8px rgba(39, 43, 59, 0.05), 0 5px 12px 4px rgba(39, 43, 59, 0.06)'
  )
  assign('tooltip-arrow-size', overrides.tooltipArrowSize, tokens['n-8'])
  assign('tooltip-bg', overrides.tooltipBg, tokens['filled-oppo'])
  assign(
    'tooltip-box-shadow',
    overrides.tooltipBoxShadow,
    '0 12px 48px 16px rgba(39, 43, 59, 0.03), 0 9px 28px 8px rgba(39, 43, 59, 0.05), 0 5px 12px 4px rgba(39, 43, 59, 0.06)'
  )
  assign('tooltip-close-icon-color', overrides.tooltipCloseIconColor, tokens['icon-secondary'])
  assign('tooltip-close-icon-padding', overrides.tooltipCloseIconPadding, tokens['padding-super-tight'])
  assign('tooltip-close-icon-size', overrides.tooltipCloseIconSize, tokens['n-12'])
  assign('tooltip-color', overrides.tooltipColor, tokens['text-secondary'])
  assign('tooltip-font-size', overrides.tooltipFontSize, tokens['typography-body-size-main'])
  assign('tooltip-line-height', overrides.tooltipLineHeight, tokens['typography-body-line-height-size-main'])
  assign('tooltip-padding', overrides.tooltipPadding, tokens['padding-loose'])
  assign('tooltip-radius', overrides.tooltipRadius, tokens['radius-main'])
  assign('tooltip-z-index', overrides.tooltipZIndex, '500')
  return tokens
}
