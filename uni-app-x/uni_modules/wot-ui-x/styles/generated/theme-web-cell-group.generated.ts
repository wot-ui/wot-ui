// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'cell-group-bg',
  'cell-group-font-weight',
  'cell-group-insert-margin',
  'cell-group-insert-radius',
  'cell-group-padding',
  'cell-group-title-color',
  'cell-group-title-font-size',
  'cell-group-value-color',
  'cell-group-value-font-size'
] as const
export type WebCellGroupOwnToken = (typeof scopeTokenNames)[number]
export type WebCellGroupToken = WebBaseToken | WebCellGroupOwnToken
export type WebCellGroupTheme = Record<WebCellGroupToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCellGroupTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCellGroupTheme {
  const tokens = { ...base } as WebCellGroupTheme
  const assign = (key: WebCellGroupOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('cell-group-bg', overrides.cellGroupBg, tokens['filled-oppo'])
  assign('cell-group-font-weight', overrides.cellGroupFontWeight, tokens['font-weight-medium'])
  assign('cell-group-insert-margin', overrides.cellGroupInsertMargin, tokens['spacing-zero'] + ' ' + tokens['spacing-extra-loose'])
  assign('cell-group-insert-radius', overrides.cellGroupInsertRadius, tokens['radius-large'])
  assign('cell-group-padding', overrides.cellGroupPadding, tokens['padding-loose'])
  assign('cell-group-title-color', overrides.cellGroupTitleColor, tokens['text-main'])
  assign('cell-group-title-font-size', overrides.cellGroupTitleFontSize, tokens['typography-body-size-main'])
  assign('cell-group-value-color', overrides.cellGroupValueColor, tokens['text-secondary'])
  assign('cell-group-value-font-size', overrides.cellGroupValueFontSize, tokens['typography-body-size-main'])
  return tokens
}
