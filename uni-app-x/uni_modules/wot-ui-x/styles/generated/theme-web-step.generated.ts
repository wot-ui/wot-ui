// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'step-circle-bg',
  'step-circle-border-radius',
  'step-circle-icon-size',
  'step-circle-text-color',
  'step-circle-text-finished-color',
  'step-circle-text-font-size',
  'step-circle-text-font-weight',
  'step-circle-text-line-height',
  'step-circle-text-process-color',
  'step-content-margin-top',
  'step-description-color',
  'step-description-font-size',
  'step-description-font-weight',
  'step-description-line-height',
  'step-description-margin-top',
  'step-description-padding',
  'step-dot-error-bg',
  'step-dot-finished-bg',
  'step-dot-finished-border-color',
  'step-dot-process-bg',
  'step-dot-process-border-color',
  'step-dot-size',
  'step-dot-wait-bg',
  'step-error-bg',
  'step-error-color',
  'step-finished-bg',
  'step-icon-color',
  'step-icon-color-active',
  'step-icon-error-color',
  'step-icon-size',
  'step-indicator-size',
  'step-line-active-color',
  'step-line-color',
  'step-line-spacing',
  'step-process-bg',
  'step-title-color',
  'step-title-color-active',
  'step-title-error-color',
  'step-title-font-size',
  'step-title-font-weight',
  'step-title-line-height',
  'step-vertical-content-margin-left',
  'step-vertical-content-padding-bottom',
  'step-vertical-header-dot-top'
] as const
export type WebStepOwnToken = (typeof scopeTokenNames)[number]
export type WebStepToken = WebBaseToken | WebStepOwnToken
export type WebStepTheme = Record<WebStepToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebStepTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebStepTheme {
  const tokens = { ...base } as WebStepTheme
  const assign = (key: WebStepOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('step-circle-bg', overrides.stepCircleBg, tokens['filled-strong'])
  assign('step-circle-border-radius', overrides.stepCircleBorderRadius, tokens['radius-full'])
  assign('step-circle-icon-size', overrides.stepCircleIconSize, tokens['n-12'])
  assign('step-circle-text-color', overrides.stepCircleTextColor, tokens['text-secondary'])
  assign('step-circle-text-finished-color', overrides.stepCircleTextFinishedColor, tokens['primary-6'])
  assign('step-circle-text-font-size', overrides.stepCircleTextFontSize, tokens['typography-label-size-main'])
  assign('step-circle-text-font-weight', overrides.stepCircleTextFontWeight, tokens['font-weight-medium'])
  assign('step-circle-text-line-height', overrides.stepCircleTextLineHeight, tokens['typography-label-line-height-size-main'])
  assign('step-circle-text-process-color', overrides.stepCircleTextProcessColor, tokens['text-white'])
  assign('step-content-margin-top', overrides.stepContentMarginTop, tokens['spacing-super-tight'])
  assign('step-description-color', overrides.stepDescriptionColor, tokens['text-secondary'])
  assign('step-description-font-size', overrides.stepDescriptionFontSize, tokens['typography-label-size-main'])
  assign('step-description-font-weight', overrides.stepDescriptionFontWeight, tokens['font-weight-regular'])
  assign('step-description-line-height', overrides.stepDescriptionLineHeight, tokens['typography-label-line-height-size-main'])
  assign('step-description-margin-top', overrides.stepDescriptionMarginTop, tokens['spacing-super-tight'])
  assign('step-description-padding', overrides.stepDescriptionPadding, tokens['padding-zero'] + ' ' + tokens['padding-ultra-tight'])
  assign('step-dot-error-bg', overrides.stepDotErrorBg, tokens['danger-main'])
  assign('step-dot-finished-bg', overrides.stepDotFinishedBg, tokens['primary-3'])
  assign('step-dot-finished-border-color', overrides.stepDotFinishedBorderColor, tokens['primary-6'])
  assign('step-dot-process-bg', overrides.stepDotProcessBg, tokens['primary-6'])
  assign('step-dot-process-border-color', overrides.stepDotProcessBorderColor, tokens['primary-3'])
  assign('step-dot-size', overrides.stepDotSize, tokens['n-10'])
  assign('step-dot-wait-bg', overrides.stepDotWaitBg, tokens['filled-strong'])
  assign('step-error-bg', overrides.stepErrorBg, tokens['danger-main'])
  assign('step-error-color', overrides.stepErrorColor, tokens['text-white'])
  assign('step-finished-bg', overrides.stepFinishedBg, tokens['primary-1'])
  assign('step-icon-color', overrides.stepIconColor, tokens['icon-auxiliary'])
  assign('step-icon-color-active', overrides.stepIconColorActive, tokens['primary-6'])
  assign('step-icon-error-color', overrides.stepIconErrorColor, tokens['danger-main'])
  assign('step-icon-size', overrides.stepIconSize, tokens['n-18'])
  assign('step-indicator-size', overrides.stepIndicatorSize, tokens['n-18'])
  assign('step-line-active-color', overrides.stepLineActiveColor, tokens['primary-6'])
  assign('step-line-color', overrides.stepLineColor, tokens['border-main'])
  assign('step-line-spacing', overrides.stepLineSpacing, tokens['spacing-tight'])
  assign('step-process-bg', overrides.stepProcessBg, tokens['primary-6'])
  assign('step-title-color', overrides.stepTitleColor, tokens['text-secondary'])
  assign('step-title-color-active', overrides.stepTitleColorActive, tokens['primary-6'])
  assign('step-title-error-color', overrides.stepTitleErrorColor, tokens['danger-main'])
  assign('step-title-font-size', overrides.stepTitleFontSize, tokens['typography-body-size-main'])
  assign('step-title-font-weight', overrides.stepTitleFontWeight, tokens['font-weight-regular'])
  assign('step-title-line-height', overrides.stepTitleLineHeight, tokens['typography-body-line-height-size-main'])
  assign('step-vertical-content-margin-left', overrides.stepVerticalContentMarginLeft, tokens['n-32'])
  assign('step-vertical-content-padding-bottom', overrides.stepVerticalContentPaddingBottom, tokens['n-20'])
  assign('step-vertical-header-dot-top', overrides.stepVerticalHeaderDotTop, tokens['n-6'])
  return tokens
}
