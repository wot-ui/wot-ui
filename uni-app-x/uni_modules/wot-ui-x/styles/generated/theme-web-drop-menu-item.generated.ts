// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'drop-item-icon-color',
  'drop-item-icon-size',
  'drop-item-modal-bg',
  'drop-item-option-padding',
  'drop-item-popup-border-top',
  'drop-item-text-color',
  'drop-item-text-color-active',
  'drop-item-text-font-size',
  'drop-item-text-line-height',
  'drop-item-tip-color',
  'drop-item-tip-color-active',
  'drop-item-tip-font-size',
  'drop-item-tip-line-height',
  'drop-item-tip-spacing'
] as const
export type WebDropMenuItemOwnToken = (typeof scopeTokenNames)[number]
export type WebDropMenuItemToken = WebBaseToken | WebDropMenuItemOwnToken
export type WebDropMenuItemTheme = Record<WebDropMenuItemToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebDropMenuItemTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebDropMenuItemTheme {
  const tokens = { ...base } as WebDropMenuItemTheme
  const assign = (key: WebDropMenuItemOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('drop-item-icon-color', overrides.dropItemIconColor, tokens['primary-6'])
  assign('drop-item-icon-size', overrides.dropItemIconSize, tokens['n-20'])
  assign('drop-item-modal-bg', overrides.dropItemModalBg, tokens['opac-7_55'])
  assign('drop-item-option-padding', overrides.dropItemOptionPadding, tokens['padding-loose'])
  assign('drop-item-popup-border-top', overrides.dropItemPopupBorderTop, tokens['stroke-main'] + ' solid ' + tokens['border-main'])
  assign('drop-item-text-color', overrides.dropItemTextColor, tokens['text-main'])
  assign('drop-item-text-color-active', overrides.dropItemTextColorActive, tokens['primary-6'])
  assign('drop-item-text-font-size', overrides.dropItemTextFontSize, tokens['typography-body-size-extra-large'])
  assign('drop-item-text-line-height', overrides.dropItemTextLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('drop-item-tip-color', overrides.dropItemTipColor, tokens['text-auxiliary'])
  assign('drop-item-tip-color-active', overrides.dropItemTipColorActive, tokens['primary-5'])
  assign('drop-item-tip-font-size', overrides.dropItemTipFontSize, tokens['typography-body-size-main'])
  assign('drop-item-tip-line-height', overrides.dropItemTipLineHeight, tokens['typography-body-line-height-size-main'])
  assign('drop-item-tip-spacing', overrides.dropItemTipSpacing, tokens['spacing-tight'])
  return tokens
}
