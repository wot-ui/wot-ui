// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'collapse-item-arrow-color',
  'collapse-item-arrow-size',
  'collapse-item-body-color',
  'collapse-item-body-font-size',
  'collapse-item-body-line-height',
  'collapse-item-body-padding',
  'collapse-item-header-padding',
  'collapse-item-title-color',
  'collapse-item-title-font-size',
  'collapse-item-title-line-height'
] as const
export type WebCollapseItemOwnToken = (typeof scopeTokenNames)[number]
export type WebCollapseItemToken = WebBaseToken | WebCollapseItemOwnToken
export type WebCollapseItemTheme = Record<WebCollapseItemToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCollapseItemTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebCollapseItemTheme {
  const tokens = { ...base } as WebCollapseItemTheme
  const assign = (key: WebCollapseItemOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('collapse-item-arrow-color', overrides.collapseItemArrowColor, tokens['icon-secondary'])
  assign('collapse-item-arrow-size', overrides.collapseItemArrowSize, tokens['n-16'])
  assign('collapse-item-body-color', overrides.collapseItemBodyColor, tokens['text-auxiliary'])
  assign('collapse-item-body-font-size', overrides.collapseItemBodyFontSize, tokens['typography-label-size-large'])
  assign('collapse-item-body-line-height', overrides.collapseItemBodyLineHeight, tokens['typography-label-line-height-size-large'])
  assign('collapse-item-body-padding', overrides.collapseItemBodyPadding, tokens['padding-loose'] + ' ' + tokens['padding-extra-loose'])
  assign('collapse-item-header-padding', overrides.collapseItemHeaderPadding, tokens['padding-extra-loose'])
  assign('collapse-item-title-color', overrides.collapseItemTitleColor, tokens['text-main'])
  assign('collapse-item-title-font-size', overrides.collapseItemTitleFontSize, tokens['typography-body-size-extra-large'])
  assign('collapse-item-title-line-height', overrides.collapseItemTitleLineHeight, tokens['typography-body-line-height-size-extra-large'])
  return tokens
}
