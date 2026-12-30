// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'popover-arrow-box-shadow',
  'popover-arrow-size',
  'popover-bg',
  'popover-border-color',
  'popover-box-shadow',
  'popover-close-icon-color',
  'popover-close-icon-padding',
  'popover-close-icon-size',
  'popover-color',
  'popover-font-size',
  'popover-line-height',
  'popover-menu-icon-margin-right',
  'popover-menu-icon-size',
  'popover-padding',
  'popover-radius',
  'popover-z-index'
] as const
export type WebPopoverOwnToken = (typeof scopeTokenNames)[number]
export type WebPopoverToken = WebBaseToken | WebPopoverOwnToken
export type WebPopoverTheme = Record<WebPopoverToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebPopoverTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebPopoverTheme {
  const tokens = { ...base } as WebPopoverTheme
  const assign = (key: WebPopoverOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign(
    'popover-arrow-box-shadow',
    overrides.popoverArrowBoxShadow,
    '0 12px 48px 16px rgba(39, 43, 59, 0.03), 0 9px 28px 8px rgba(39, 43, 59, 0.05), 0 5px 12px 4px rgba(39, 43, 59, 0.06)'
  )
  assign('popover-arrow-size', overrides.popoverArrowSize, tokens['n-8'])
  assign('popover-bg', overrides.popoverBg, tokens['filled-oppo'])
  assign('popover-border-color', overrides.popoverBorderColor, tokens['border-main'])
  assign(
    'popover-box-shadow',
    overrides.popoverBoxShadow,
    '0 12px 48px 16px rgba(39, 43, 59, 0.03), 0 9px 28px 8px rgba(39, 43, 59, 0.05), 0 5px 12px 4px rgba(39, 43, 59, 0.06)'
  )
  assign('popover-close-icon-color', overrides.popoverCloseIconColor, tokens['icon-secondary'])
  assign('popover-close-icon-padding', overrides.popoverCloseIconPadding, tokens['padding-super-tight'])
  assign('popover-close-icon-size', overrides.popoverCloseIconSize, tokens['n-12'])
  assign('popover-color', overrides.popoverColor, tokens['text-secondary'])
  assign('popover-font-size', overrides.popoverFontSize, tokens['typography-body-size-main'])
  assign('popover-line-height', overrides.popoverLineHeight, tokens['typography-body-line-height-size-main'])
  assign('popover-menu-icon-margin-right', overrides.popoverMenuIconMarginRight, tokens['spacing-super-tight'])
  assign('popover-menu-icon-size', overrides.popoverMenuIconSize, tokens['n-18'])
  assign('popover-padding', overrides.popoverPadding, tokens['padding-loose'])
  assign('popover-radius', overrides.popoverRadius, tokens['radius-main'])
  assign('popover-z-index', overrides.popoverZIndex, '500')
  return tokens
}
