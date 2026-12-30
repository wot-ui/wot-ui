// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'action-sheet-action-bg',
  'action-sheet-action-color',
  'action-sheet-action-font-size',
  'action-sheet-action-line-height',
  'action-sheet-action-padding',
  'action-sheet-active-bg',
  'action-sheet-bg',
  'action-sheet-cancel-bg',
  'action-sheet-cancel-color',
  'action-sheet-cancel-font-size',
  'action-sheet-cancel-line-height',
  'action-sheet-cancel-padding',
  'action-sheet-close-color',
  'action-sheet-close-font-size',
  'action-sheet-close-right',
  'action-sheet-description-color',
  'action-sheet-description-font-size',
  'action-sheet-description-line-height',
  'action-sheet-description-margin-top',
  'action-sheet-disabled-color',
  'action-sheet-gap-bg',
  'action-sheet-gap-height',
  'action-sheet-loading-size',
  'action-sheet-panel-bg',
  'action-sheet-panel-img-radius',
  'action-sheet-panel-img-size',
  'action-sheet-panel-img-spacing',
  'action-sheet-panel-padding',
  'action-sheet-panel-title-color',
  'action-sheet-panel-title-font-size',
  'action-sheet-panel-title-line-height',
  'action-sheet-panel-width',
  'action-sheet-panels-padding',
  'action-sheet-panels-wrap-padding',
  'action-sheet-radius',
  'action-sheet-title-bg',
  'action-sheet-title-color',
  'action-sheet-title-font-size',
  'action-sheet-title-font-weight',
  'action-sheet-title-height',
  'action-sheet-title-line-height'
] as const
export type WebActionSheetOwnToken = (typeof scopeTokenNames)[number]
export type WebActionSheetToken = WebBaseToken | WebActionSheetOwnToken
export type WebActionSheetTheme = Record<WebActionSheetToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebActionSheetTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebActionSheetTheme {
  const tokens = { ...base } as WebActionSheetTheme
  const assign = (key: WebActionSheetOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('action-sheet-action-bg', overrides.actionSheetActionBg, tokens['filled-oppo'])
  assign('action-sheet-action-color', overrides.actionSheetActionColor, tokens['text-main'])
  assign('action-sheet-action-font-size', overrides.actionSheetActionFontSize, tokens['typography-title-size-main'])
  assign('action-sheet-action-line-height', overrides.actionSheetActionLineHeight, tokens['typography-title-line-height-size-main'])
  assign('action-sheet-action-padding', overrides.actionSheetActionPadding, tokens['padding-extra-loose'] + ' ' + tokens['padding-loose'])
  assign('action-sheet-active-bg', overrides.actionSheetActiveBg, tokens['filled-content'])
  assign('action-sheet-bg', overrides.actionSheetBg, tokens['filled-oppo'])
  assign('action-sheet-cancel-bg', overrides.actionSheetCancelBg, tokens['filled-oppo'])
  assign('action-sheet-cancel-color', overrides.actionSheetCancelColor, tokens['text-main'])
  assign('action-sheet-cancel-font-size', overrides.actionSheetCancelFontSize, tokens['typography-title-size-main'])
  assign('action-sheet-cancel-line-height', overrides.actionSheetCancelLineHeight, tokens['typography-title-line-height-size-main'])
  assign('action-sheet-cancel-padding', overrides.actionSheetCancelPadding, tokens['padding-extra-loose'] + ' ' + tokens['padding-loose'])
  assign('action-sheet-close-color', overrides.actionSheetCloseColor, tokens['icon-secondary'])
  assign('action-sheet-close-font-size', overrides.actionSheetCloseFontSize, tokens['n-24'])
  assign('action-sheet-close-right', overrides.actionSheetCloseRight, tokens['spacing-loose'])
  assign('action-sheet-description-color', overrides.actionSheetDescriptionColor, tokens['text-auxiliary'])
  assign('action-sheet-description-font-size', overrides.actionSheetDescriptionFontSize, tokens['typography-body-size-main'])
  assign('action-sheet-description-line-height', overrides.actionSheetDescriptionLineHeight, tokens['typography-body-line-height-size-main'])
  assign('action-sheet-description-margin-top', overrides.actionSheetDescriptionMarginTop, tokens['spacing-tight'])
  assign('action-sheet-disabled-color', overrides.actionSheetDisabledColor, tokens['text-disabled'])
  assign('action-sheet-gap-bg', overrides.actionSheetGapBg, tokens['filled-bottom'])
  assign('action-sheet-gap-height', overrides.actionSheetGapHeight, tokens['spacing-tight'])
  assign('action-sheet-loading-size', overrides.actionSheetLoadingSize, tokens['n-20'])
  assign('action-sheet-panel-bg', overrides.actionSheetPanelBg, tokens['filled-oppo'])
  assign('action-sheet-panel-img-radius', overrides.actionSheetPanelImgRadius, tokens['radius-main'])
  assign('action-sheet-panel-img-size', overrides.actionSheetPanelImgSize, tokens['n-24'])
  assign('action-sheet-panel-img-spacing', overrides.actionSheetPanelImgSpacing, tokens['spacing-zero'] + ' auto ' + tokens['spacing-tight'])
  assign('action-sheet-panel-padding', overrides.actionSheetPanelPadding, tokens['padding-main'] + ' ' + tokens['padding-zero'])
  assign('action-sheet-panel-title-color', overrides.actionSheetPanelTitleColor, tokens['text-auxiliary'])
  assign('action-sheet-panel-title-font-size', overrides.actionSheetPanelTitleFontSize, tokens['typography-label-size-main'])
  assign('action-sheet-panel-title-line-height', overrides.actionSheetPanelTitleLineHeight, tokens['typography-label-line-height-size-main'])
  assign('action-sheet-panel-width', overrides.actionSheetPanelWidth, tokens['n-88'])
  assign('action-sheet-panels-padding', overrides.actionSheetPanelsPadding, tokens['padding-zero'] + ' ' + tokens['padding-main'])
  assign('action-sheet-panels-wrap-padding', overrides.actionSheetPanelsWrapPadding, tokens['padding-main'] + ' ' + tokens['padding-zero'])
  assign('action-sheet-radius', overrides.actionSheetRadius, tokens['radius-large'])
  assign('action-sheet-title-bg', overrides.actionSheetTitleBg, tokens['filled-oppo'])
  assign('action-sheet-title-color', overrides.actionSheetTitleColor, tokens['text-main'])
  assign('action-sheet-title-font-size', overrides.actionSheetTitleFontSize, tokens['typography-title-size-main'])
  assign('action-sheet-title-font-weight', overrides.actionSheetTitleFontWeight, tokens['font-weight-medium'])
  assign('action-sheet-title-height', overrides.actionSheetTitleHeight, tokens['n-56'])
  assign('action-sheet-title-line-height', overrides.actionSheetTitleLineHeight, tokens['typography-title-line-height-size-main'])
  return tokens
}
