// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'table-bg',
  'table-border-color',
  'table-border-width',
  'table-cell-font-size',
  'table-cell-line-height',
  'table-cell-padding',
  'table-color',
  'table-shadow-gradient',
  'table-sort-button-height',
  'table-stripe-bg'
] as const
export type WebTableOwnToken = (typeof scopeTokenNames)[number]
export type WebTableToken = WebBaseToken | WebTableOwnToken
export type WebTableTheme = Record<WebTableToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTableTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTableTheme {
  const tokens = { ...base } as WebTableTheme
  const assign = (key: WebTableOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('table-bg', overrides.tableBg, tokens['filled-oppo'])
  assign('table-border-color', overrides.tableBorderColor, tokens['border-main'])
  assign('table-border-width', overrides.tableBorderWidth, tokens['stroke-main'])
  assign('table-cell-font-size', overrides.tableCellFontSize, tokens['typography-body-size-main'])
  assign('table-cell-line-height', overrides.tableCellLineHeight, tokens['typography-body-line-height-size-main'])
  assign('table-cell-padding', overrides.tableCellPadding, tokens['padding-loose'] + ' ' + tokens['padding-extra-loose'])
  assign('table-color', overrides.tableColor, tokens['text-main'])
  assign(
    'table-shadow-gradient',
    overrides.tableShadowGradient,
    'linear-gradient(to left, ' + tokens['base-transparent'] + ' 0%, ' + tokens['opac-2_04'] + ' 100%)'
  )
  assign('table-sort-button-height', overrides.tableSortButtonHeight, tokens['n-20'])
  assign('table-stripe-bg', overrides.tableStripeBg, tokens['filled-bottom'])
  return tokens
}
