// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'dialog-action-text-border',
  'dialog-action-text-border-color',
  'dialog-action-text-button-padding',
  'dialog-actions-confirm-font-weight',
  'dialog-actions-padding',
  'dialog-actions-padding-vertical',
  'dialog-actions-spacing',
  'dialog-actions-spacing-vertical',
  'dialog-bg',
  'dialog-body-element-spacing',
  'dialog-body-element-spacing-large',
  'dialog-body-padding',
  'dialog-close-icon-color',
  'dialog-close-icon-right',
  'dialog-close-icon-size',
  'dialog-close-icon-top',
  'dialog-content-color',
  'dialog-content-font-size',
  'dialog-content-input-bg',
  'dialog-content-input-error-color',
  'dialog-content-input-font-size',
  'dialog-content-input-line-height',
  'dialog-content-input-padding-top',
  'dialog-content-line-height',
  'dialog-content-max-height',
  'dialog-error-color',
  'dialog-icon-margin-bottom',
  'dialog-icon-size',
  'dialog-img-border-radius',
  'dialog-primary-color',
  'dialog-radius',
  'dialog-success-color',
  'dialog-title-color',
  'dialog-title-font-size',
  'dialog-title-font-weight',
  'dialog-title-line-height',
  'dialog-warning-color',
  'dialog-width'
] as const
export type WebDialogOwnToken = (typeof scopeTokenNames)[number]
export type WebDialogToken = WebBaseToken | WebDialogOwnToken
export type WebDialogTheme = Record<WebDialogToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebDialogTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebDialogTheme {
  const tokens = { ...base } as WebDialogTheme
  const assign = (key: WebDialogOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('dialog-action-text-border', overrides.dialogActionTextBorder, tokens['stroke-light'])
  assign('dialog-action-text-border-color', overrides.dialogActionTextBorderColor, tokens['border-main'])
  assign('dialog-action-text-button-padding', overrides.dialogActionTextButtonPadding, tokens['padding-loose'] + ' ' + tokens['padding-extra-loose'])
  assign('dialog-actions-confirm-font-weight', overrides.dialogActionsConfirmFontWeight, tokens['font-weight-medium'])
  assign('dialog-actions-padding', overrides.dialogActionsPadding, tokens['padding-super-loose'])
  assign(
    'dialog-actions-padding-vertical',
    overrides.dialogActionsPaddingVertical,
    tokens['padding-super-loose'] + ' ' + tokens['padding-loose'] + ' ' + tokens['padding-loose']
  )
  assign('dialog-actions-spacing', overrides.dialogActionsSpacing, tokens['spacing-loose'])
  assign('dialog-actions-spacing-vertical', overrides.dialogActionsSpacingVertical, tokens['spacing-tight'])
  assign('dialog-bg', overrides.dialogBg, tokens['filled-oppo'])
  assign('dialog-body-element-spacing', overrides.dialogBodyElementSpacing, tokens['spacing-tight'])
  assign('dialog-body-element-spacing-large', overrides.dialogBodyElementSpacingLarge, tokens['spacing-extra-loose'])
  assign('dialog-body-padding', overrides.dialogBodyPadding, tokens['padding-super-loose'] + ' ' + tokens['padding-super-loose'] + ' 0')
  assign('dialog-close-icon-color', overrides.dialogCloseIconColor, tokens['icon-secondary'])
  assign('dialog-close-icon-right', overrides.dialogCloseIconRight, tokens['spacing-extra-loose'])
  assign('dialog-close-icon-size', overrides.dialogCloseIconSize, tokens['n-18'])
  assign('dialog-close-icon-top', overrides.dialogCloseIconTop, tokens['spacing-extra-loose'])
  assign('dialog-content-color', overrides.dialogContentColor, tokens['text-secondary'])
  assign('dialog-content-font-size', overrides.dialogContentFontSize, tokens['typography-body-size-main'])
  assign('dialog-content-input-bg', overrides.dialogContentInputBg, tokens['filled-bottom'])
  assign('dialog-content-input-error-color', overrides.dialogContentInputErrorColor, tokens['danger-main'])
  assign('dialog-content-input-font-size', overrides.dialogContentInputFontSize, tokens['typography-label-size-main'])
  assign('dialog-content-input-line-height', overrides.dialogContentInputLineHeight, tokens['typography-label-line-height-size-main'])
  assign('dialog-content-input-padding-top', overrides.dialogContentInputPaddingTop, tokens['spacing-tight'])
  assign('dialog-content-line-height', overrides.dialogContentLineHeight, tokens['typography-body-line-height-size-main'])
  assign('dialog-content-max-height', overrides.dialogContentMaxHeight, '340px')
  assign('dialog-error-color', overrides.dialogErrorColor, tokens['danger-main'])
  assign('dialog-icon-margin-bottom', overrides.dialogIconMarginBottom, tokens['spacing-tight'])
  assign('dialog-icon-size', overrides.dialogIconSize, tokens['n-48'])
  assign('dialog-img-border-radius', overrides.dialogImgBorderRadius, tokens['radius-large'])
  assign('dialog-primary-color', overrides.dialogPrimaryColor, tokens['primary-6'])
  assign('dialog-radius', overrides.dialogRadius, tokens['radius-large'])
  assign('dialog-success-color', overrides.dialogSuccessColor, tokens['success-main'])
  assign('dialog-title-color', overrides.dialogTitleColor, tokens['text-main'])
  assign('dialog-title-font-size', overrides.dialogTitleFontSize, tokens['typography-body-size-extra-large'])
  assign('dialog-title-font-weight', overrides.dialogTitleFontWeight, tokens['font-weight-medium'])
  assign('dialog-title-line-height', overrides.dialogTitleLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('dialog-warning-color', overrides.dialogWarningColor, tokens['warning-main'])
  assign('dialog-width', overrides.dialogWidth, '280px')
  return tokens
}
