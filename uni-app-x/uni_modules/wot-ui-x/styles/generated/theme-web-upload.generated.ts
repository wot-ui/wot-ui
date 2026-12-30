// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'upload-border-color',
  'upload-border-radius',
  'upload-close-bg',
  'upload-close-border-radius',
  'upload-close-icon-color',
  'upload-close-icon-size',
  'upload-close-padding',
  'upload-close-radius',
  'upload-cover-icon-size',
  'upload-evoke-bg',
  'upload-evoke-color',
  'upload-evoke-color-disabled',
  'upload-evoke-font-size',
  'upload-evoke-icon-color',
  'upload-evoke-icon-color-disabled',
  'upload-evoke-icon-size',
  'upload-evoke-line-height',
  'upload-file-color',
  'upload-file-font-size',
  'upload-file-line-height',
  'upload-file-padding',
  'upload-mask-bg',
  'upload-preview-icon-color',
  'upload-preview-icon-size',
  'upload-preview-margin',
  'upload-progress-color',
  'upload-progress-font-size',
  'upload-progress-line-height',
  'upload-radius',
  'upload-row-spacing',
  'upload-size',
  'upload-video-icon-color',
  'upload-video-icon-size'
] as const
export type WebUploadOwnToken = (typeof scopeTokenNames)[number]
export type WebUploadToken = WebBaseToken | WebUploadOwnToken
export type WebUploadTheme = Record<WebUploadToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebUploadTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebUploadTheme {
  const tokens = { ...base } as WebUploadTheme
  const assign = (key: WebUploadOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('upload-border-color', overrides.uploadBorderColor, tokens['border-main'])
  assign('upload-border-radius', overrides.uploadBorderRadius, tokens['radius-main'])
  assign('upload-close-bg', overrides.uploadCloseBg, tokens['opacfilled-main-cover'])
  assign(
    'upload-close-border-radius',
    overrides.uploadCloseBorderRadius,
    tokens['radius-zero'] + ' ' + tokens['radius-zero'] + ' ' + tokens['radius-zero'] + ' ' + tokens['radius-main']
  )
  assign('upload-close-icon-color', overrides.uploadCloseIconColor, tokens['icon-white'])
  assign('upload-close-icon-size', overrides.uploadCloseIconSize, tokens['n-16'])
  assign('upload-close-padding', overrides.uploadClosePadding, tokens['padding-ultra-tight'])
  assign('upload-close-radius', overrides.uploadCloseRadius, tokens['upload-close-border-radius'])
  assign('upload-cover-icon-size', overrides.uploadCoverIconSize, tokens['n-24'])
  assign('upload-evoke-bg', overrides.uploadEvokeBg, tokens['filled-bottom'])
  assign('upload-evoke-color', overrides.uploadEvokeColor, tokens['text-auxiliary'])
  assign('upload-evoke-color-disabled', overrides.uploadEvokeColorDisabled, tokens['text-disabled'])
  assign('upload-evoke-font-size', overrides.uploadEvokeFontSize, tokens['typography-body-size-main'])
  assign('upload-evoke-icon-color', overrides.uploadEvokeIconColor, tokens['icon-auxiliary'])
  assign('upload-evoke-icon-color-disabled', overrides.uploadEvokeIconColorDisabled, tokens['icon-disabled'])
  assign('upload-evoke-icon-size', overrides.uploadEvokeIconSize, tokens['n-32'])
  assign('upload-evoke-line-height', overrides.uploadEvokeLineHeight, tokens['typography-body-line-height-size-main'])
  assign('upload-file-color', overrides.uploadFileColor, tokens['text-secondary'])
  assign('upload-file-font-size', overrides.uploadFileFontSize, tokens['typography-label-size-main'])
  assign('upload-file-line-height', overrides.uploadFileLineHeight, tokens['typography-label-line-height-size-main'])
  assign('upload-file-padding', overrides.uploadFilePadding, tokens['padding-zero'] + ' ' + tokens['padding-tight'])
  assign('upload-mask-bg', overrides.uploadMaskBg, tokens['opacfilled-main-cover'])
  assign('upload-preview-icon-color', overrides.uploadPreviewIconColor, tokens['icon-white'])
  assign('upload-preview-icon-size', overrides.uploadPreviewIconSize, tokens['n-24'])
  assign(
    'upload-preview-margin',
    overrides.uploadPreviewMargin,
    tokens['spacing-zero'] + ' ' + tokens['spacing-tight'] + ' ' + tokens['spacing-tight'] + ' ' + tokens['spacing-zero']
  )
  assign('upload-progress-color', overrides.uploadProgressColor, tokens['text-white'])
  assign('upload-progress-font-size', overrides.uploadProgressFontSize, tokens['typography-body-size-main'])
  assign('upload-progress-line-height', overrides.uploadProgressLineHeight, tokens['typography-body-line-height-size-main'])
  assign('upload-radius', overrides.uploadRadius, tokens['upload-border-radius'])
  assign('upload-row-spacing', overrides.uploadRowSpacing, tokens['spacing-tight'])
  assign('upload-size', overrides.uploadSize, tokens['n-88'])
  assign('upload-video-icon-color', overrides.uploadVideoIconColor, tokens['icon-white'])
  assign('upload-video-icon-size', overrides.uploadVideoIconSize, tokens['n-24'])
  return tokens
}
