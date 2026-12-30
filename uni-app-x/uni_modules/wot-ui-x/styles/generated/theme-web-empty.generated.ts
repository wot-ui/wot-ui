// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'empty-icon-color',
  'empty-icon-size',
  'empty-padding-bottom',
  'empty-text-color',
  'empty-text-font-size',
  'empty-text-font-weight',
  'empty-text-line-height',
  'empty-text-margin-top'
] as const
export type WebEmptyOwnToken = (typeof scopeTokenNames)[number]
export type WebEmptyToken = WebBaseToken | WebEmptyOwnToken
export type WebEmptyTheme = Record<WebEmptyToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebEmptyTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebEmptyTheme {
  const tokens = { ...base } as WebEmptyTheme
  const assign = (key: WebEmptyOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('empty-icon-color', overrides.emptyIconColor, tokens['icon-disabled'])
  assign('empty-icon-size', overrides.emptyIconSize, tokens['n-98'])
  assign('empty-padding-bottom', overrides.emptyPaddingBottom, tokens['spacing-ultra-loose'])
  assign('empty-text-color', overrides.emptyTextColor, tokens['text-main'])
  assign('empty-text-font-size', overrides.emptyTextFontSize, tokens['typography-body-size-extra-large'])
  assign('empty-text-font-weight', overrides.emptyTextFontWeight, tokens['typography-body-font-weight-strong'])
  assign('empty-text-line-height', overrides.emptyTextLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('empty-text-margin-top', overrides.emptyTextMarginTop, tokens['spacing-loose'])
  return tokens
}
