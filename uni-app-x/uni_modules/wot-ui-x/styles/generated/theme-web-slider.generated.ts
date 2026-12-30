// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'slider-bar-bg',
  'slider-bar-height',
  'slider-bar-height-capsule',
  'slider-bar-height-vertical',
  'slider-bar-radius',
  'slider-capsule-track-inset',
  'slider-dot-bg',
  'slider-dot-popover-arrow-height',
  'slider-dot-popover-arrow-width',
  'slider-dot-popover-bg',
  'slider-dot-popover-color',
  'slider-dot-popover-duration-enter',
  'slider-dot-popover-duration-exit',
  'slider-dot-popover-easing-enter',
  'slider-dot-popover-easing-exit',
  'slider-dot-popover-font-size',
  'slider-dot-popover-gap',
  'slider-dot-popover-line-height',
  'slider-dot-popover-padding',
  'slider-dot-popover-radius',
  'slider-dot-shadow',
  'slider-dot-size',
  'slider-extreme-spacing',
  'slider-line-bg',
  'slider-line-height-capsule',
  'slider-marks-desc-capsule-spacing',
  'slider-marks-desc-spacing',
  'slider-marks-extra-capsule-padding',
  'slider-marks-extra-padding',
  'slider-opacity-disabled',
  'slider-scale-bg',
  'slider-scale-bg-active',
  'slider-scale-border-radius',
  'slider-scale-capsule-bg',
  'slider-scale-capsule-border-radius',
  'slider-scale-capsule-width',
  'slider-scale-desc-color',
  'slider-scale-desc-font-size',
  'slider-scale-desc-line-height',
  'slider-scale-size',
  'slider-value-color',
  'slider-value-font-size'
] as const
export type WebSliderOwnToken = (typeof scopeTokenNames)[number]
export type WebSliderToken = WebBaseToken | WebSliderOwnToken
export type WebSliderTheme = Record<WebSliderToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSliderTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSliderTheme {
  const tokens = { ...base } as WebSliderTheme
  const assign = (key: WebSliderOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('slider-bar-bg', overrides.sliderBarBg, tokens['filled-strong'])
  assign('slider-bar-height', overrides.sliderBarHeight, tokens['n-2'])
  assign('slider-bar-height-capsule', overrides.sliderBarHeightCapsule, tokens['n-24'])
  assign('slider-bar-height-vertical', overrides.sliderBarHeightVertical, tokens['n-248'])
  assign('slider-bar-radius', overrides.sliderBarRadius, tokens['radius-full'])
  assign('slider-capsule-track-inset', overrides.sliderCapsuleTrackInset, tokens['n-3'])
  assign('slider-dot-bg', overrides.sliderDotBg, tokens['filled-oppo'])
  assign('slider-dot-popover-arrow-height', overrides.sliderDotPopoverArrowHeight, tokens['n-6'])
  assign('slider-dot-popover-arrow-width', overrides.sliderDotPopoverArrowWidth, tokens['n-12'])
  assign('slider-dot-popover-bg', overrides.sliderDotPopoverBg, tokens['opacfilled-tooltip-toast-cover'])
  assign('slider-dot-popover-color', overrides.sliderDotPopoverColor, tokens['text-white'])
  assign('slider-dot-popover-duration-enter', overrides.sliderDotPopoverDurationEnter, '200ms')
  assign('slider-dot-popover-duration-exit', overrides.sliderDotPopoverDurationExit, '100ms')
  assign('slider-dot-popover-easing-enter', overrides.sliderDotPopoverEasingEnter, 'cubic-bezier(0.34, 1.56, 0.64, 1)')
  assign('slider-dot-popover-easing-exit', overrides.sliderDotPopoverEasingExit, 'cubic-bezier(0.4, 0, 1, 1)')
  assign('slider-dot-popover-font-size', overrides.sliderDotPopoverFontSize, tokens['typography-body-size-main'])
  assign('slider-dot-popover-gap', overrides.sliderDotPopoverGap, tokens['n-3'])
  assign('slider-dot-popover-line-height', overrides.sliderDotPopoverLineHeight, tokens['typography-body-line-height-size-main'])
  assign('slider-dot-popover-padding', overrides.sliderDotPopoverPadding, tokens['padding-extra-tight'] + ' ' + tokens['padding-loose'])
  assign('slider-dot-popover-radius', overrides.sliderDotPopoverRadius, tokens['radius-main'])
  assign('slider-dot-shadow', overrides.sliderDotShadow, '0 2px 8px 0 rgba(0, 0, 0, 0.1)')
  assign('slider-dot-size', overrides.sliderDotSize, tokens['n-24'])
  assign('slider-extreme-spacing', overrides.sliderExtremeSpacing, tokens['spacing-loose'])
  assign('slider-line-bg', overrides.sliderLineBg, tokens['primary-6'])
  assign('slider-line-height-capsule', overrides.sliderLineHeightCapsule, tokens['n-18'])
  assign(
    'slider-marks-desc-capsule-spacing',
    overrides.sliderMarksDescCapsuleSpacing,
    'calc(' + tokens['slider-dot-size'] + ' + ' + tokens['spacing-super-tight'] + ')'
  )
  assign(
    'slider-marks-desc-spacing',
    overrides.sliderMarksDescSpacing,
    'calc(' + tokens['slider-dot-size'] + ' / 2 + ' + tokens['spacing-tight'] + ')'
  )
  assign('slider-marks-extra-capsule-padding', overrides.sliderMarksExtraCapsulePadding, tokens['padding-ultra-loose'])
  assign('slider-marks-extra-padding', overrides.sliderMarksExtraPadding, tokens['padding-super-loose'])
  assign('slider-opacity-disabled', overrides.sliderOpacityDisabled, tokens['opacity-disabled'])
  assign('slider-scale-bg', overrides.sliderScaleBg, tokens['filled-strong'])
  assign('slider-scale-bg-active', overrides.sliderScaleBgActive, tokens['primary-6'])
  assign('slider-scale-border-radius', overrides.sliderScaleBorderRadius, tokens['radius-full'])
  assign('slider-scale-capsule-bg', overrides.sliderScaleCapsuleBg, tokens['filled-strong'])
  assign('slider-scale-capsule-border-radius', overrides.sliderScaleCapsuleBorderRadius, tokens['radius-zero'])
  assign('slider-scale-capsule-width', overrides.sliderScaleCapsuleWidth, tokens['n-2'])
  assign('slider-scale-desc-color', overrides.sliderScaleDescColor, tokens['text-main'])
  assign('slider-scale-desc-font-size', overrides.sliderScaleDescFontSize, tokens['typography-body-size-main'])
  assign('slider-scale-desc-line-height', overrides.sliderScaleDescLineHeight, tokens['typography-body-line-height-size-main'])
  assign('slider-scale-size', overrides.sliderScaleSize, tokens['n-6'])
  assign('slider-value-color', overrides.sliderValueColor, tokens['text-secondary'])
  assign('slider-value-font-size', overrides.sliderValueFontSize, tokens['typography-body-size-main'])
  return tokens
}
