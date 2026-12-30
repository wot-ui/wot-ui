// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'curtain-content-close-color',
  'curtain-content-close-inset',
  'curtain-content-close-size',
  'curtain-content-radius'
] as const
export type WebCurtainOwnToken = (typeof scopeTokenNames)[number]
export type WebCurtainToken = WebBaseToken | WebCurtainOwnToken
export type WebCurtainTheme = Record<WebCurtainToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCurtainTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCurtainTheme {
  const tokens = { ...base } as WebCurtainTheme
  const assign = (key: WebCurtainOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('curtain-content-close-color', overrides.curtainContentCloseColor, tokens['text-white'])
  assign('curtain-content-close-inset', overrides.curtainContentCloseInset, tokens['spacing-extra-loose'])
  assign('curtain-content-close-size', overrides.curtainContentCloseSize, tokens['n-32'])
  assign('curtain-content-radius', overrides.curtainContentRadius, tokens['radius-large'])
  return tokens
}
