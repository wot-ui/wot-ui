// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'button-danger-bg',
  'button-danger-bg-active',
  'button-danger-color',
  'button-danger-color-active',
  'button-danger-plain-bg',
  'button-danger-plain-bg-active',
  'button-danger-plain-border',
  'button-danger-plain-border-active',
  'button-danger-soft-bg',
  'button-danger-soft-bg-active',
  'button-disabled',
  'button-font-size-large',
  'button-font-size-medium',
  'button-font-size-mini',
  'button-font-size-small',
  'button-height-large',
  'button-height-medium',
  'button-height-mini',
  'button-height-small',
  'button-info-bg',
  'button-info-bg-active',
  'button-info-color',
  'button-info-color-active',
  'button-info-plain-bg',
  'button-info-plain-bg-active',
  'button-info-plain-border',
  'button-info-plain-border-active',
  'button-info-soft-bg',
  'button-info-soft-bg-active',
  'button-loading-size',
  'button-loading-spacing',
  'button-main-color',
  'button-only-icon-padding-large',
  'button-only-icon-padding-medium',
  'button-only-icon-padding-mini',
  'button-only-icon-padding-small',
  'button-padding-large',
  'button-padding-medium',
  'button-padding-mini',
  'button-padding-small',
  'button-primary-bg',
  'button-primary-bg-active',
  'button-primary-color',
  'button-primary-color-active',
  'button-primary-plain-bg',
  'button-primary-plain-bg-active',
  'button-primary-plain-border',
  'button-primary-plain-border-active',
  'button-primary-soft-bg',
  'button-primary-soft-bg-active',
  'button-radius-full',
  'button-radius-main',
  'button-size-icon-large',
  'button-size-icon-medium',
  'button-size-icon-mini',
  'button-size-icon-small',
  'button-spacing-block',
  'button-spacing-large',
  'button-spacing-medium',
  'button-spacing-mini',
  'button-spacing-small',
  'button-success-bg',
  'button-success-bg-active',
  'button-success-color',
  'button-success-color-active',
  'button-success-plain-bg',
  'button-success-plain-bg-active',
  'button-success-plain-border',
  'button-success-plain-border-active',
  'button-success-soft-bg',
  'button-success-soft-bg-active',
  'button-warning-bg',
  'button-warning-bg-active',
  'button-warning-color',
  'button-warning-color-active',
  'button-warning-plain-bg',
  'button-warning-plain-bg-active',
  'button-warning-plain-border',
  'button-warning-plain-border-active',
  'button-warning-soft-bg',
  'button-warning-soft-bg-active'
] as const
export type WebButtonOwnToken = (typeof scopeTokenNames)[number]
export type WebButtonToken = WebBaseToken | WebButtonOwnToken
export type WebButtonTheme = Record<WebButtonToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebButtonTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebButtonTheme {
  const tokens = { ...base } as WebButtonTheme
  const assign = (key: WebButtonOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('button-danger-bg', overrides.buttonDangerBg, tokens['danger-main'])
  assign('button-danger-bg-active', overrides.buttonDangerBgActive, tokens['danger-clicked'])
  assign('button-danger-color', overrides.buttonDangerColor, tokens['danger-main'])
  assign('button-danger-color-active', overrides.buttonDangerColorActive, tokens['danger-clicked'])
  assign('button-danger-plain-bg', overrides.buttonDangerPlainBg, tokens['filled-zero'])
  assign('button-danger-plain-bg-active', overrides.buttonDangerPlainBgActive, tokens['danger-surface'])
  assign('button-danger-plain-border', overrides.buttonDangerPlainBorder, tokens['danger-main'])
  assign('button-danger-plain-border-active', overrides.buttonDangerPlainBorderActive, tokens['danger-clicked'])
  assign('button-danger-soft-bg', overrides.buttonDangerSoftBg, tokens['danger-surface'])
  assign('button-danger-soft-bg-active', overrides.buttonDangerSoftBgActive, tokens['danger-particular'])
  assign('button-disabled', overrides.buttonDisabled, tokens['opacity-disabled'])
  assign('button-font-size-large', overrides.buttonFontSizeLarge, tokens['typography-body-size-extra-large'])
  assign('button-font-size-medium', overrides.buttonFontSizeMedium, tokens['typography-body-size-extra-large'])
  assign('button-font-size-mini', overrides.buttonFontSizeMini, tokens['typography-body-size-main'])
  assign('button-font-size-small', overrides.buttonFontSizeSmall, tokens['typography-body-size-main'])
  assign('button-height-large', overrides.buttonHeightLarge, tokens['n-44'])
  assign('button-height-medium', overrides.buttonHeightMedium, tokens['n-40'])
  assign('button-height-mini', overrides.buttonHeightMini, tokens['n-28'])
  assign('button-height-small', overrides.buttonHeightSmall, tokens['n-32'])
  assign('button-info-bg', overrides.buttonInfoBg, tokens['filled-content'])
  assign('button-info-bg-active', overrides.buttonInfoBgActive, tokens['filled-strong'])
  assign('button-info-color', overrides.buttonInfoColor, tokens['text-main'])
  assign('button-info-color-active', overrides.buttonInfoColorActive, tokens['text-secondary'])
  assign('button-info-plain-bg', overrides.buttonInfoPlainBg, tokens['filled-zero'])
  assign('button-info-plain-bg-active', overrides.buttonInfoPlainBgActive, tokens['filled-bottom'])
  assign('button-info-plain-border', overrides.buttonInfoPlainBorder, tokens['border-main'])
  assign('button-info-plain-border-active', overrides.buttonInfoPlainBorderActive, tokens['border-strong'])
  assign('button-info-soft-bg', overrides.buttonInfoSoftBg, tokens['filled-bottom'])
  assign('button-info-soft-bg-active', overrides.buttonInfoSoftBgActive, tokens['filled-content'])
  assign('button-loading-size', overrides.buttonLoadingSize, tokens['n-20'])
  assign('button-loading-spacing', overrides.buttonLoadingSpacing, tokens['spacing-extra-tight'])
  assign('button-main-color', overrides.buttonMainColor, tokens['text-white'])
  assign('button-only-icon-padding-large', overrides.buttonOnlyIconPaddingLarge, tokens['padding-main'])
  assign('button-only-icon-padding-medium', overrides.buttonOnlyIconPaddingMedium, tokens['padding-tight'])
  assign('button-only-icon-padding-mini', overrides.buttonOnlyIconPaddingMini, tokens['padding-super-tight'])
  assign('button-only-icon-padding-small', overrides.buttonOnlyIconPaddingSmall, tokens['padding-extra-tight'])
  assign('button-padding-large', overrides.buttonPaddingLarge, tokens['padding-zero'] + ' ' + tokens['padding-super-loose'])
  assign('button-padding-medium', overrides.buttonPaddingMedium, tokens['padding-zero'] + ' ' + tokens['padding-extra-loose'])
  assign('button-padding-mini', overrides.buttonPaddingMini, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
  assign('button-padding-small', overrides.buttonPaddingSmall, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
  assign('button-primary-bg', overrides.buttonPrimaryBg, tokens['primary-6'])
  assign('button-primary-bg-active', overrides.buttonPrimaryBgActive, tokens['primary-7'])
  assign('button-primary-color', overrides.buttonPrimaryColor, tokens['primary-6'])
  assign('button-primary-color-active', overrides.buttonPrimaryColorActive, tokens['primary-7'])
  assign('button-primary-plain-bg', overrides.buttonPrimaryPlainBg, tokens['filled-zero'])
  assign('button-primary-plain-bg-active', overrides.buttonPrimaryPlainBgActive, tokens['primary-1'])
  assign('button-primary-plain-border', overrides.buttonPrimaryPlainBorder, tokens['primary-6'])
  assign('button-primary-plain-border-active', overrides.buttonPrimaryPlainBorderActive, tokens['primary-7'])
  assign('button-primary-soft-bg', overrides.buttonPrimarySoftBg, tokens['primary-1'])
  assign('button-primary-soft-bg-active', overrides.buttonPrimarySoftBgActive, tokens['primary-2'])
  assign('button-radius-full', overrides.buttonRadiusFull, tokens['radius-full'])
  assign('button-radius-main', overrides.buttonRadiusMain, tokens['radius-main'])
  assign('button-size-icon-large', overrides.buttonSizeIconLarge, tokens['n-22'])
  assign('button-size-icon-medium', overrides.buttonSizeIconMedium, tokens['n-20'])
  assign('button-size-icon-mini', overrides.buttonSizeIconMini, tokens['n-14'])
  assign('button-size-icon-small', overrides.buttonSizeIconSmall, tokens['n-16'])
  assign('button-spacing-block', overrides.buttonSpacingBlock, tokens['spacing-tight'])
  assign('button-spacing-large', overrides.buttonSpacingLarge, tokens['spacing-extra-tight'])
  assign('button-spacing-medium', overrides.buttonSpacingMedium, tokens['spacing-extra-tight'])
  assign('button-spacing-mini', overrides.buttonSpacingMini, tokens['spacing-super-tight'])
  assign('button-spacing-small', overrides.buttonSpacingSmall, tokens['spacing-super-tight'])
  assign('button-success-bg', overrides.buttonSuccessBg, tokens['success-main'])
  assign('button-success-bg-active', overrides.buttonSuccessBgActive, tokens['success-clicked'])
  assign('button-success-color', overrides.buttonSuccessColor, tokens['success-main'])
  assign('button-success-color-active', overrides.buttonSuccessColorActive, tokens['success-clicked'])
  assign('button-success-plain-bg', overrides.buttonSuccessPlainBg, tokens['filled-zero'])
  assign('button-success-plain-bg-active', overrides.buttonSuccessPlainBgActive, tokens['success-surface'])
  assign('button-success-plain-border', overrides.buttonSuccessPlainBorder, tokens['success-main'])
  assign('button-success-plain-border-active', overrides.buttonSuccessPlainBorderActive, tokens['success-clicked'])
  assign('button-success-soft-bg', overrides.buttonSuccessSoftBg, tokens['success-surface'])
  assign('button-success-soft-bg-active', overrides.buttonSuccessSoftBgActive, tokens['success-particular'])
  assign('button-warning-bg', overrides.buttonWarningBg, tokens['warning-main'])
  assign('button-warning-bg-active', overrides.buttonWarningBgActive, tokens['warning-clicked'])
  assign('button-warning-color', overrides.buttonWarningColor, tokens['warning-main'])
  assign('button-warning-color-active', overrides.buttonWarningColorActive, tokens['warning-clicked'])
  assign('button-warning-plain-bg', overrides.buttonWarningPlainBg, tokens['filled-zero'])
  assign('button-warning-plain-bg-active', overrides.buttonWarningPlainBgActive, tokens['warning-surface'])
  assign('button-warning-plain-border', overrides.buttonWarningPlainBorder, tokens['warning-main'])
  assign('button-warning-plain-border-active', overrides.buttonWarningPlainBorderActive, tokens['warning-clicked'])
  assign('button-warning-soft-bg', overrides.buttonWarningSoftBg, tokens['warning-surface'])
  assign('button-warning-soft-bg-active', overrides.buttonWarningSoftBgActive, tokens['warning-particular'])
  return tokens
}
