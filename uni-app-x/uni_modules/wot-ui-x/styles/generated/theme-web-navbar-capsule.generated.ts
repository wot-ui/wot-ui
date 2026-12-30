// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'navbar-capsule-border-color',
  'navbar-capsule-border-width',
  'navbar-capsule-height',
  'navbar-capsule-icon-color',
  'navbar-capsule-icon-size',
  'navbar-capsule-radius',
  'navbar-capsule-sperator-color',
  'navbar-capsule-sperator-height',
  'navbar-capsule-sperator-width',
  'navbar-capsule-width'
] as const
export type WebNavbarCapsuleOwnToken = (typeof scopeTokenNames)[number]
export type WebNavbarCapsuleToken = WebBaseToken | WebNavbarCapsuleOwnToken
export type WebNavbarCapsuleTheme = Record<WebNavbarCapsuleToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebNavbarCapsuleTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebNavbarCapsuleTheme {
  const tokens = { ...base } as WebNavbarCapsuleTheme
  const assign = (key: WebNavbarCapsuleOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('navbar-capsule-border-color', overrides.navbarCapsuleBorderColor, tokens['border-light'])
  assign('navbar-capsule-border-width', overrides.navbarCapsuleBorderWidth, tokens['n-1'])
  assign('navbar-capsule-height', overrides.navbarCapsuleHeight, tokens['n-32'])
  assign('navbar-capsule-icon-color', overrides.navbarCapsuleIconColor, tokens['text-main'])
  assign('navbar-capsule-icon-size', overrides.navbarCapsuleIconSize, tokens['n-20'])
  assign('navbar-capsule-radius', overrides.navbarCapsuleRadius, tokens['radius-super-large'])
  assign('navbar-capsule-sperator-color', overrides.navbarCapsuleSperatorColor, tokens['border-light'])
  assign('navbar-capsule-sperator-height', overrides.navbarCapsuleSperatorHeight, tokens['n-18'])
  assign('navbar-capsule-sperator-width', overrides.navbarCapsuleSperatorWidth, tokens['n-1'])
  assign('navbar-capsule-width', overrides.navbarCapsuleWidth, tokens['n-88'])
  return tokens
}
