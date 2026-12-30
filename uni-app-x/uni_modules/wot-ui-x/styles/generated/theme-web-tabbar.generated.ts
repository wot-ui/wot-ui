// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'tabbar-bg',
  'tabbar-height',
  'tabbar-round-margin-horizontal',
  'tabbar-round-radius',
  'tabbar-round-shadow',
  'tabbar-z-index'
] as const
export type WebTabbarOwnToken = (typeof scopeTokenNames)[number]
export type WebTabbarToken = WebBaseToken | WebTabbarOwnToken
export type WebTabbarTheme = Record<WebTabbarToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTabbarTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTabbarTheme {
  const tokens = { ...base } as WebTabbarTheme
  const assign = (key: WebTabbarOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('tabbar-bg', overrides.tabbarBg, tokens['filled-oppo'])
  assign('tabbar-height', overrides.tabbarHeight, tokens['n-50'])
  assign('tabbar-round-margin-horizontal', overrides.tabbarRoundMarginHorizontal, tokens['spacing-extra-loose'])
  assign('tabbar-round-radius', overrides.tabbarRoundRadius, tokens['radius-full'])
  assign(
    'tabbar-round-shadow',
    overrides.tabbarRoundShadow,
    '0 5px 5px -3px ' + tokens['opac-3_08'] + ', 0 8px 10px 1px ' + tokens['opac-2_04'] + ', 0 3px 14px 2px ' + tokens['opac-2_04']
  )
  assign('tabbar-z-index', overrides.tabbarZIndex, '10')
  return tokens
}
