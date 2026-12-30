// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'loadmore-color',
  'loadmore-font-size',
  'loadmore-height',
  'loadmore-line-height',
  'loadmore-loading-size',
  'loadmore-loading-spacing',
  'loadmore-padding',
  'loadmore-refresh-color',
  'loadmore-refresh-font-size',
  'loadmore-retry-spacing'
] as const
export type WebLoadmoreOwnToken = (typeof scopeTokenNames)[number]
export type WebLoadmoreToken = WebBaseToken | WebLoadmoreOwnToken
export type WebLoadmoreTheme = Record<WebLoadmoreToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebLoadmoreTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebLoadmoreTheme {
  const tokens = { ...base } as WebLoadmoreTheme
  const assign = (key: WebLoadmoreOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('loadmore-color', overrides.loadmoreColor, tokens['text-secondary'])
  assign('loadmore-font-size', overrides.loadmoreFontSize, tokens['typography-body-size-main'])
  assign('loadmore-height', overrides.loadmoreHeight, tokens['n-48'])
  assign('loadmore-line-height', overrides.loadmoreLineHeight, tokens['typography-body-line-height-size-main'])
  assign('loadmore-loading-size', overrides.loadmoreLoadingSize, tokens['n-28'])
  assign('loadmore-loading-spacing', overrides.loadmoreLoadingSpacing, tokens['spacing-tight'])
  assign('loadmore-padding', overrides.loadmorePadding, tokens['spacing-main'] + ' ' + tokens['spacing-loose'])
  assign('loadmore-refresh-color', overrides.loadmoreRefreshColor, tokens['primary-6'])
  assign('loadmore-refresh-font-size', overrides.loadmoreRefreshFontSize, tokens['typography-body-size-extra-large'])
  assign('loadmore-retry-spacing', overrides.loadmoreRetrySpacing, '0 ' + tokens['spacing-extra-tight'])
  return tokens
}
