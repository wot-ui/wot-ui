// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['resize-container-min-size', 'resize-wrapper-z-index'] as const
export type WebResizeOwnToken = (typeof scopeTokenNames)[number]
export type WebResizeToken = WebBaseToken | WebResizeOwnToken
export type WebResizeTheme = Record<WebResizeToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebResizeTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebResizeTheme {
  const tokens = { ...base } as WebResizeTheme
  const assign = (key: WebResizeOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('resize-container-min-size', overrides.resizeContainerMinSize, tokens['n-1'])
  assign('resize-wrapper-z-index', overrides.resizeWrapperZIndex, '-9999')
  return tokens
}
