// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'grid-item-bg',
  'grid-item-border-color',
  'grid-item-border-width',
  'grid-item-font-size',
  'grid-item-hover-bg',
  'grid-item-icon-color',
  'grid-item-icon-size',
  'grid-item-line-height',
  'grid-item-padding',
  'grid-item-text-color',
  'grid-item-text-spacing'
] as const
export type WebGridItemOwnToken = (typeof scopeTokenNames)[number]
export type WebGridItemToken = WebBaseToken | WebGridItemOwnToken
export type WebGridItemTheme = Record<WebGridItemToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebGridItemTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebGridItemTheme {
  const tokens = { ...base } as WebGridItemTheme
  const assign = (key: WebGridItemOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('grid-item-bg', overrides.gridItemBg, tokens['filled-oppo'])
  assign('grid-item-border-color', overrides.gridItemBorderColor, tokens['border-main'])
  assign('grid-item-border-width', overrides.gridItemBorderWidth, tokens['stroke-main'])
  assign('grid-item-font-size', overrides.gridItemFontSize, tokens['typography-body-size-extra-large'])
  assign('grid-item-hover-bg', overrides.gridItemHoverBg, tokens['feedback-hover'])
  assign('grid-item-icon-color', overrides.gridItemIconColor, tokens['icon-secondary'])
  assign('grid-item-icon-size', overrides.gridItemIconSize, tokens['n-32'])
  assign('grid-item-line-height', overrides.gridItemLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('grid-item-padding', overrides.gridItemPadding, tokens['padding-loose'] + ' ' + tokens['padding-loose'])
  assign('grid-item-text-color', overrides.gridItemTextColor, tokens['text-main'])
  assign('grid-item-text-spacing', overrides.gridItemTextSpacing, tokens['spacing-super-tight'])
  return tokens
}
