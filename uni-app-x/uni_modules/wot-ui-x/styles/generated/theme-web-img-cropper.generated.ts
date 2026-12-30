// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'img-cropper-bg',
  'img-cropper-cancel-color',
  'img-cropper-cancel-font-size',
  'img-cropper-corner-color',
  'img-cropper-corner-length',
  'img-cropper-corner-size',
  'img-cropper-cut-border-color',
  'img-cropper-cut-z-index',
  'img-cropper-footer-btn-margin',
  'img-cropper-footer-padding',
  'img-cropper-footer-z-index',
  'img-cropper-gridline-border-color',
  'img-cropper-icon-color',
  'img-cropper-icon-size',
  'img-cropper-img-z-index',
  'img-cropper-overlay-bg',
  'img-cropper-overlay-bg-highlight',
  'img-cropper-overlay-transition-duration',
  'img-cropper-wrapper-bg',
  'img-cropper-z-index'
] as const
export type WebImgCropperOwnToken = (typeof scopeTokenNames)[number]
export type WebImgCropperToken = WebBaseToken | WebImgCropperOwnToken
export type WebImgCropperTheme = Record<WebImgCropperToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebImgCropperTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebImgCropperTheme {
  const tokens = { ...base } as WebImgCropperTheme
  const assign = (key: WebImgCropperOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('img-cropper-bg', overrides.imgCropperBg, tokens['base-black'])
  assign('img-cropper-cancel-color', overrides.imgCropperCancelColor, tokens['base-white'])
  assign('img-cropper-cancel-font-size', overrides.imgCropperCancelFontSize, tokens['typography-body-size-extra-large'])
  assign('img-cropper-corner-color', overrides.imgCropperCornerColor, tokens['base-white'])
  assign('img-cropper-corner-length', overrides.imgCropperCornerLength, tokens['n-20'])
  assign('img-cropper-corner-size', overrides.imgCropperCornerSize, tokens['stroke-bold'])
  assign('img-cropper-cut-border-color', overrides.imgCropperCutBorderColor, tokens['base-white'])
  assign('img-cropper-cut-z-index', overrides.imgCropperCutZIndex, '9')
  assign('img-cropper-footer-btn-margin', overrides.imgCropperFooterBtnMargin, tokens['spacing-extra-spacious'])
  assign('img-cropper-footer-padding', overrides.imgCropperFooterPadding, tokens['padding-extra-loose'])
  assign('img-cropper-footer-z-index', overrides.imgCropperFooterZIndex, '10')
  assign('img-cropper-gridline-border-color', overrides.imgCropperGridlineBorderColor, tokens['base-white'])
  assign('img-cropper-icon-color', overrides.imgCropperIconColor, tokens['base-white'])
  assign('img-cropper-icon-size', overrides.imgCropperIconSize, tokens['n-36'])
  assign('img-cropper-img-z-index', overrides.imgCropperImgZIndex, '2')
  assign('img-cropper-overlay-bg', overrides.imgCropperOverlayBg, tokens['opac-10_85'])
  assign('img-cropper-overlay-bg-highlight', overrides.imgCropperOverlayBgHighlight, tokens['base-transparent'])
  assign('img-cropper-overlay-transition-duration', overrides.imgCropperOverlayTransitionDuration, '0.2s')
  assign('img-cropper-wrapper-bg', overrides.imgCropperWrapperBg, tokens['opac-7_45'])
  assign('img-cropper-z-index', overrides.imgCropperZIndex, '1')
  return tokens
}
