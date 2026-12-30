// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'action-sheet-close-color',
  'action-sheet-close-font-size',
  'action-sheet-close-right',
  'cascader-action-right',
  'cascader-bg',
  'cascader-confirm-color',
  'cascader-confirm-font-size',
  'cascader-confirm-font-weight',
  'cascader-confirm-line-height',
  'cascader-confirm-opacity-disabled',
  'cascader-list-checked-icon-size',
  'cascader-list-checked-icon-spacing',
  'cascader-list-height',
  'cascader-list-item-color',
  'cascader-list-item-color-checked',
  'cascader-list-item-font-size',
  'cascader-list-item-font-weight-checked',
  'cascader-list-item-line-height',
  'cascader-list-item-opacity-disabled',
  'cascader-list-item-padding',
  'cascader-list-tip-color',
  'cascader-list-tip-font-size',
  'cascader-list-tip-line-height',
  'cascader-list-tip-margin-top',
  'cascader-loading-icon-size',
  'cascader-loading-opacity'
] as const
export type WebCascaderOwnToken = (typeof scopeTokenNames)[number]
export type WebCascaderToken = WebBaseToken | WebCascaderOwnToken
export type WebCascaderTheme = Record<WebCascaderToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCascaderTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCascaderTheme {
  const tokens = { ...base } as WebCascaderTheme
  const assign = (key: WebCascaderOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('action-sheet-close-color', overrides.actionSheetCloseColor, tokens['icon-secondary'])
  assign('action-sheet-close-font-size', overrides.actionSheetCloseFontSize, tokens['n-24'])
  assign('action-sheet-close-right', overrides.actionSheetCloseRight, tokens['spacing-loose'])
  assign('cascader-action-right', overrides.cascaderActionRight, tokens['spacing-loose'])
  assign('cascader-bg', overrides.cascaderBg, tokens['filled-oppo'])
  assign('cascader-confirm-color', overrides.cascaderConfirmColor, tokens['primary-6'])
  assign('cascader-confirm-font-size', overrides.cascaderConfirmFontSize, tokens['typography-body-size-large'])
  assign('cascader-confirm-font-weight', overrides.cascaderConfirmFontWeight, tokens['font-weight-regular'])
  assign('cascader-confirm-line-height', overrides.cascaderConfirmLineHeight, tokens['typography-body-line-height-size-large'])
  assign('cascader-confirm-opacity-disabled', overrides.cascaderConfirmOpacityDisabled, tokens['opacity-disabled'])
  assign('cascader-list-checked-icon-size', overrides.cascaderListCheckedIconSize, tokens['n-20'])
  assign('cascader-list-checked-icon-spacing', overrides.cascaderListCheckedIconSpacing, tokens['spacing-tight'])
  assign('cascader-list-height', overrides.cascaderListHeight, 'calc(336 * ' + tokens['n-1'] + ')')
  assign('cascader-list-item-color', overrides.cascaderListItemColor, tokens['text-main'])
  assign('cascader-list-item-color-checked', overrides.cascaderListItemColorChecked, tokens['primary-6'])
  assign('cascader-list-item-font-size', overrides.cascaderListItemFontSize, tokens['typography-body-size-extra-large'])
  assign('cascader-list-item-font-weight-checked', overrides.cascaderListItemFontWeightChecked, tokens['font-weight-medium'])
  assign('cascader-list-item-line-height', overrides.cascaderListItemLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('cascader-list-item-opacity-disabled', overrides.cascaderListItemOpacityDisabled, tokens['opacity-disabled'])
  assign('cascader-list-item-padding', overrides.cascaderListItemPadding, tokens['padding-extra-loose'] + ' ' + tokens['padding-loose'])
  assign('cascader-list-tip-color', overrides.cascaderListTipColor, tokens['text-secondary'])
  assign('cascader-list-tip-font-size', overrides.cascaderListTipFontSize, tokens['typography-label-size-main'])
  assign('cascader-list-tip-line-height', overrides.cascaderListTipLineHeight, tokens['typography-label-line-height-size-main'])
  assign('cascader-list-tip-margin-top', overrides.cascaderListTipMarginTop, tokens['spacing-ultra-tight'])
  assign('cascader-loading-icon-size', overrides.cascaderLoadingIconSize, tokens['n-48'])
  assign('cascader-loading-opacity', overrides.cascaderLoadingOpacity, tokens['opacity-disabled'])
  return tokens
}
