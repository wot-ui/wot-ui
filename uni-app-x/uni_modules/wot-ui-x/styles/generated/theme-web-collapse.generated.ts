// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'collapse-arrow-size',
  'collapse-bg',
  'collapse-body-color',
  'collapse-body-font-size',
  'collapse-more-color',
  'collapse-more-font-size',
  'collapse-more-margin-top',
  'collapse-more-text-margin-right',
  'collapse-padding'
] as const
export type WebCollapseOwnToken = (typeof scopeTokenNames)[number]
export type WebCollapseToken = WebBaseToken | WebCollapseOwnToken
export type WebCollapseTheme = Record<WebCollapseToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCollapseTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCollapseTheme {
  const tokens = { ...base } as WebCollapseTheme
  const assign = (key: WebCollapseOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('collapse-arrow-size', overrides.collapseArrowSize, tokens['n-16'])
  assign('collapse-bg', overrides.collapseBg, tokens['filled-oppo'])
  assign('collapse-body-color', overrides.collapseBodyColor, tokens['text-auxiliary'])
  assign('collapse-body-font-size', overrides.collapseBodyFontSize, tokens['typography-label-size-large'])
  assign('collapse-more-color', overrides.collapseMoreColor, tokens['primary-6'])
  assign('collapse-more-font-size', overrides.collapseMoreFontSize, tokens['typography-body-size-main'])
  assign('collapse-more-margin-top', overrides.collapseMoreMarginTop, tokens['spacing-main'])
  assign('collapse-more-text-margin-right', overrides.collapseMoreTextMarginRight, tokens['spacing-super-tight'])
  assign('collapse-padding', overrides.collapsePadding, tokens['padding-loose'])
  return tokens
}
