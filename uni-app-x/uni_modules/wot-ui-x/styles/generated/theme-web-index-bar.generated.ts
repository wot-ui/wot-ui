// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'index-bar-current-index-bg',
  'index-bar-current-index-color',
  'index-bar-current-index-font-size',
  'index-bar-current-index-size',
  'index-bar-current-index-z-index',
  'index-bar-index-bg-active',
  'index-bar-index-border-radius',
  'index-bar-index-color',
  'index-bar-index-color-active',
  'index-bar-index-font-size',
  'index-bar-index-font-weight',
  'index-bar-index-height',
  'index-bar-index-width',
  'index-bar-sidebar-right'
] as const
export type WebIndexBarOwnToken = (typeof scopeTokenNames)[number]
export type WebIndexBarToken = WebBaseToken | WebIndexBarOwnToken
export type WebIndexBarTheme = Record<WebIndexBarToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebIndexBarTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebIndexBarTheme {
  const tokens = { ...base } as WebIndexBarTheme
  const assign = (key: WebIndexBarOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('index-bar-current-index-bg', overrides.indexBarCurrentIndexBg, tokens['primary-6'])
  assign('index-bar-current-index-color', overrides.indexBarCurrentIndexColor, tokens['text-white'])
  assign('index-bar-current-index-font-size', overrides.indexBarCurrentIndexFontSize, tokens['typography-title-size-extra-large'])
  assign('index-bar-current-index-size', overrides.indexBarCurrentIndexSize, tokens['n-56'])
  assign('index-bar-current-index-z-index', overrides.indexBarCurrentIndexZIndex, '10')
  assign('index-bar-index-bg-active', overrides.indexBarIndexBgActive, tokens['primary-6'])
  assign('index-bar-index-border-radius', overrides.indexBarIndexBorderRadius, tokens['radius-full'])
  assign('index-bar-index-color', overrides.indexBarIndexColor, tokens['text-auxiliary'])
  assign('index-bar-index-color-active', overrides.indexBarIndexColorActive, tokens['text-white'])
  assign('index-bar-index-font-size', overrides.indexBarIndexFontSize, tokens['typography-label-size-main'])
  assign('index-bar-index-font-weight', overrides.indexBarIndexFontWeight, tokens['font-weight-medium'])
  assign('index-bar-index-height', overrides.indexBarIndexHeight, tokens['typography-label-line-height-size-main'])
  assign('index-bar-index-width', overrides.indexBarIndexWidth, tokens['typography-label-line-height-size-main'])
  assign('index-bar-sidebar-right', overrides.indexBarSidebarRight, tokens['spacing-super-tight'])
  return tokens
}
