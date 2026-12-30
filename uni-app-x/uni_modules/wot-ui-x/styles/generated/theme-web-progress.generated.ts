// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'progress-bar-height',
  'progress-bg',
  'progress-color',
  'progress-danger-color',
  'progress-height',
  'progress-icon-size',
  'progress-inner-label-color',
  'progress-inner-padding',
  'progress-inner-zero-bg',
  'progress-inner-zero-color',
  'progress-label-color',
  'progress-label-font-size',
  'progress-label-line-height',
  'progress-label-margin-left',
  'progress-label-width',
  'progress-radius',
  'progress-success-color',
  'progress-warning-color'
] as const
export type WebProgressOwnToken = (typeof scopeTokenNames)[number]
export type WebProgressToken = WebBaseToken | WebProgressOwnToken
export type WebProgressTheme = Record<WebProgressToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebProgressTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebProgressTheme {
  const tokens = { ...base } as WebProgressTheme
  const assign = (key: WebProgressOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('progress-bar-height', overrides.progressBarHeight, tokens['n-8'])
  assign('progress-bg', overrides.progressBg, tokens['filled-content'])
  assign('progress-color', overrides.progressColor, tokens['primary-6'])
  assign('progress-danger-color', overrides.progressDangerColor, tokens['danger-main'])
  assign('progress-height', overrides.progressHeight, tokens['n-18'])
  assign('progress-icon-size', overrides.progressIconSize, tokens['n-18'])
  assign('progress-inner-label-color', overrides.progressInnerLabelColor, tokens['text-white'])
  assign('progress-inner-padding', overrides.progressInnerPadding, tokens['padding-zero'] + ' ' + tokens['padding-tight'])
  assign('progress-inner-zero-bg', overrides.progressInnerZeroBg, tokens['primary-2'])
  assign('progress-inner-zero-color', overrides.progressInnerZeroColor, tokens['text-secondary'])
  assign('progress-label-color', overrides.progressLabelColor, tokens['text-main'])
  assign('progress-label-font-size', overrides.progressLabelFontSize, tokens['typography-label-size-large'])
  assign('progress-label-line-height', overrides.progressLabelLineHeight, tokens['typography-label-line-height-size-large'])
  assign('progress-label-margin-left', overrides.progressLabelMarginLeft, tokens['spacing-tight'])
  assign('progress-label-width', overrides.progressLabelWidth, tokens['n-34'])
  assign('progress-radius', overrides.progressRadius, tokens['radius-full'])
  assign('progress-success-color', overrides.progressSuccessColor, tokens['success-main'])
  assign('progress-warning-color', overrides.progressWarningColor, tokens['warning-main'])
  return tokens
}
