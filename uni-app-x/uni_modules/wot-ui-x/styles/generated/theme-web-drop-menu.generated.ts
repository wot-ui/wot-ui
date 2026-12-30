// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'drop-item-modal-bg',
  'drop-menu-arrow-color',
  'drop-menu-arrow-color-active',
  'drop-menu-arrow-size',
  'drop-menu-arrow-spacing',
  'drop-menu-height',
  'drop-menu-list-bg',
  'drop-menu-option-opacity-disabled',
  'drop-menu-option-padding',
  'drop-menu-option-padding-horizontal',
  'drop-menu-text-color',
  'drop-menu-text-color-active',
  'drop-menu-text-font-size',
  'drop-menu-text-font-weight-active',
  'drop-menu-text-line-height'
] as const
export type WebDropMenuOwnToken = (typeof scopeTokenNames)[number]
export type WebDropMenuToken = WebBaseToken | WebDropMenuOwnToken
export type WebDropMenuTheme = Record<WebDropMenuToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebDropMenuTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebDropMenuTheme {
  const tokens = { ...base } as WebDropMenuTheme
  const assign = (key: WebDropMenuOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('drop-item-modal-bg', overrides.dropItemModalBg, tokens['opac-7_55'])
  assign('drop-menu-arrow-color', overrides.dropMenuArrowColor, tokens['icon-auxiliary'])
  assign('drop-menu-arrow-color-active', overrides.dropMenuArrowColorActive, tokens['primary-6'])
  assign('drop-menu-arrow-size', overrides.dropMenuArrowSize, tokens['n-16'])
  assign('drop-menu-arrow-spacing', overrides.dropMenuArrowSpacing, tokens['spacing-super-tight'])
  assign('drop-menu-height', overrides.dropMenuHeight, tokens['n-48'])
  assign('drop-menu-list-bg', overrides.dropMenuListBg, tokens['filled-oppo'])
  assign('drop-menu-option-opacity-disabled', overrides.dropMenuOptionOpacityDisabled, tokens['opacity-disabled'])
  assign('drop-menu-option-padding', overrides.dropMenuOptionPadding, tokens['padding-loose'])
  assign('drop-menu-option-padding-horizontal', overrides.dropMenuOptionPaddingHorizontal, tokens['padding-extra-loose'])
  assign('drop-menu-text-color', overrides.dropMenuTextColor, tokens['text-main'])
  assign('drop-menu-text-color-active', overrides.dropMenuTextColorActive, tokens['primary-6'])
  assign('drop-menu-text-font-size', overrides.dropMenuTextFontSize, tokens['typography-body-size-extra-large'])
  assign('drop-menu-text-font-weight-active', overrides.dropMenuTextFontWeightActive, tokens['font-weight-medium'])
  assign('drop-menu-text-line-height', overrides.dropMenuTextLineHeight, tokens['typography-body-line-height-size-extra-large'])
  return tokens
}
