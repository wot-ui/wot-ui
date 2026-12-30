// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'avatar-bg',
  'avatar-border-radius',
  'avatar-border-radius-full',
  'avatar-color',
  'avatar-font-size',
  'avatar-font-size-large',
  'avatar-font-size-medium',
  'avatar-font-size-small',
  'avatar-font-weight',
  'avatar-icon-color',
  'avatar-line-height',
  'avatar-line-height-large',
  'avatar-line-height-medium',
  'avatar-line-height-small',
  'avatar-size-large',
  'avatar-size-medium',
  'avatar-size-normal',
  'avatar-size-small'
] as const
export type WebAvatarOwnToken = (typeof scopeTokenNames)[number]
export type WebAvatarToken = WebBaseToken | WebAvatarOwnToken
export type WebAvatarTheme = Record<WebAvatarToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebAvatarTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebAvatarTheme {
  const tokens = { ...base } as WebAvatarTheme
  const assign = (key: WebAvatarOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('avatar-bg', overrides.avatarBg, tokens['filled-strong'])
  assign('avatar-border-radius', overrides.avatarBorderRadius, tokens['radius-main'])
  assign('avatar-border-radius-full', overrides.avatarBorderRadiusFull, tokens['radius-full'])
  assign('avatar-color', overrides.avatarColor, tokens['text-auxiliary'])
  assign('avatar-font-size', overrides.avatarFontSize, tokens['typography-title-size-large'])
  assign('avatar-font-size-large', overrides.avatarFontSizeLarge, tokens['typography-title-size-extra-large'])
  assign('avatar-font-size-medium', overrides.avatarFontSizeMedium, tokens['typography-title-size-large'])
  assign('avatar-font-size-small', overrides.avatarFontSizeSmall, tokens['typography-title-size-main'])
  assign('avatar-font-weight', overrides.avatarFontWeight, tokens['typography-body-font-weight-strong'])
  assign('avatar-icon-color', overrides.avatarIconColor, tokens['icon-auxiliary'])
  assign('avatar-line-height', overrides.avatarLineHeight, tokens['typography-title-line-height-size-large'])
  assign('avatar-line-height-large', overrides.avatarLineHeightLarge, tokens['typography-title-line-height-size-extra-large'])
  assign('avatar-line-height-medium', overrides.avatarLineHeightMedium, tokens['typography-title-line-height-size-large'])
  assign('avatar-line-height-small', overrides.avatarLineHeightSmall, tokens['typography-title-line-height-size-main'])
  assign('avatar-size-large', overrides.avatarSizeLarge, tokens['n-56'])
  assign('avatar-size-medium', overrides.avatarSizeMedium, tokens['n-48'])
  assign('avatar-size-normal', overrides.avatarSizeNormal, tokens['n-36'])
  assign('avatar-size-small', overrides.avatarSizeSmall, tokens['n-24'])
  return tokens
}
