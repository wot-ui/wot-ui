// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'fab-actions-padding',
  'fab-transition-offset',
  'fab-trigger-height',
  'fab-trigger-icon-size',
  'fab-trigger-width',
  'fab-z-index'
] as const
export type WebFabOwnToken = (typeof scopeTokenNames)[number]
export type WebFabToken = WebBaseToken | WebFabOwnToken
export type WebFabTheme = Record<WebFabToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebFabTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebFabTheme {
  const tokens = { ...base } as WebFabTheme
  const assign = (key: WebFabOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('fab-actions-padding', overrides.fabActionsPadding, tokens['padding-extra-loose'])
  assign('fab-transition-offset', overrides.fabTransitionOffset, tokens['n-40'])
  assign('fab-trigger-height', overrides.fabTriggerHeight, tokens['n-60'])
  assign('fab-trigger-icon-size', overrides.fabTriggerIconSize, tokens['n-32'])
  assign('fab-trigger-width', overrides.fabTriggerWidth, tokens['n-60'])
  assign('fab-z-index', overrides.fabZIndex, '99')
  return tokens
}
