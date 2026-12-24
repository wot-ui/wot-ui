// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
export const scopeTokenNames = [
  'base-transparent',
  'base-white',
  'blue-1',
  'blue-10',
  'blue-2',
  'blue-4',
  'blue-5',
  'blue-6',
  'blue-7',
  'blue-9',
  'border-main',
  'border-strong',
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
  'button-warning-soft-bg-active',
  'coolgrey-1',
  'coolgrey-10',
  'coolgrey-2',
  'coolgrey-3',
  'coolgrey-4',
  'coolgrey-5',
  'coolgrey-7',
  'coolgrey-8',
  'coolgrey-9',
  'danger-clicked',
  'danger-main',
  'danger-particular',
  'danger-surface',
  'filled-bottom',
  'filled-content',
  'filled-strong',
  'filled-zero',
  'green-1',
  'green-10',
  'green-2',
  'green-4',
  'green-5',
  'green-6',
  'green-7',
  'green-9',
  'n-0',
  'n-10',
  'n-12',
  'n-14',
  'n-16',
  'n-20',
  'n-22',
  'n-28',
  'n-32',
  'n-4',
  'n-40',
  'n-44',
  'n-6',
  'n-8',
  'n-full',
  'opacity-disabled',
  'orange-1',
  'orange-10',
  'orange-2',
  'orange-4',
  'orange-5',
  'orange-6',
  'orange-7',
  'orange-9',
  'padding-extra-loose',
  'padding-extra-tight',
  'padding-loose',
  'padding-main',
  'padding-super-loose',
  'padding-super-tight',
  'padding-tight',
  'padding-zero',
  'primary-1',
  'primary-2',
  'primary-6',
  'primary-7',
  'radius-full',
  'radius-main',
  'red-1',
  'red-10',
  'red-2',
  'red-4',
  'red-5',
  'red-6',
  'red-7',
  'red-9',
  'spacing-extra-tight',
  'spacing-super-tight',
  'spacing-tight',
  'success-clicked',
  'success-main',
  'success-particular',
  'success-surface',
  'text-main',
  'text-secondary',
  'text-white',
  'typography-body-size-extra-large',
  'typography-body-size-main',
  'warning-clicked',
  'warning-main',
  'warning-particular',
  'warning-surface'
] as const
export type WebButtonToken = (typeof scopeTokenNames)[number]
export type WebButtonTheme = Record<WebButtonToken, string>
const componentNames = new Set<string>([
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
])
const componentAliases: Record<string, string> = {}
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? componentAliases[name] ?? '--wot-' + name : undefined
}
export function resolveWebButtonTheme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): WebButtonTheme {
  const tokens = {} as WebButtonTheme
  const assign = (key: WebButtonToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  if (mode === 'dark') {
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
    assign('text-main', overrides.textMain, tokens['coolgrey-1'])
    assign('n-16', overrides.n16, '16px')
    assign('padding-extra-loose', overrides.paddingExtraLoose, tokens['n-16'])
    assign('n-12', overrides.n12, '12px')
    assign('padding-loose', overrides.paddingLoose, tokens['n-12'])
    assign('coolgrey-9', overrides.coolgrey9, '#272B3BFF')
    assign('filled-content', overrides.filledContent, tokens['coolgrey-9'])
    assign('coolgrey-3', overrides.coolgrey3, '#E5E6EBFF')
    assign('coolgrey-5', overrides.coolgrey5, '#A9ACB8FF')
    assign('n-14', overrides.n14, '14px')
    assign('typography-body-size-main', overrides.typographyBodySizeMain, tokens['n-14'])
    assign('n-20', overrides.n20, '20px')
    assign('n-8', overrides.n8, '8px')
    assign('spacing-tight', overrides.spacingTight, tokens['n-8'])
    assign('coolgrey-7', overrides.coolgrey7, '#6B7085FF')
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
    assign('filled-bottom', overrides.filledBottom, tokens['coolgrey-10'])
    assign('n-4', overrides.n4, '4px')
    assign('radius-main', overrides.radiusMain, tokens['n-4'])
    assign('n-0', overrides.n0, '0px')
    assign('n-10', overrides.n10, '10px')
    assign('padding-main', overrides.paddingMain, tokens['n-10'])
    assign('padding-zero', overrides.paddingZero, tokens['n-0'])
    assign('coolgrey-8', overrides.coolgrey8, '#4E5369FF')
    assign('filled-strong', overrides.filledStrong, tokens['coolgrey-8'])
    assign('n-full', overrides.nFull, '9999px')
    assign('radius-full', overrides.radiusFull, tokens['n-full'])
    assign('n-28', overrides.n28, '28px')
    assign('border-main', overrides.borderMain, tokens['coolgrey-7'])
    assign('base-white', overrides.baseWhite, '#FFFFFFFF')
    assign('text-white', overrides.textWhite, tokens['base-white'])
    assign('red-5', overrides.red5, '#FB7C7CFF')
    assign('danger-main', overrides.dangerMain, tokens['red-5'])
    assign('n-6', overrides.n6, '6px')
    assign('text-secondary', overrides.textSecondary, tokens['coolgrey-3'])
    assign('padding-super-tight', overrides.paddingSuperTight, tokens['n-4'])
    assign('blue-5', overrides.blue5, '#4480FFFF')
    assign('primary-6', overrides.primary6, tokens['blue-5'])
    assign('green-5', overrides.green5, '#59CDAAFF')
    assign('success-main', overrides.successMain, tokens['green-5'])
    assign('orange-5', overrides.orange5, '#FFA94DFF')
    assign('warning-main', overrides.warningMain, tokens['orange-5'])
    assign('base-transparent', overrides.baseTransparent, 'transparent')
    assign('blue-1', overrides.blue1, '#F5F8FFFF')
    assign('blue-10', overrides.blue10, '#0A235CFF')
    assign('blue-2', overrides.blue2, '#E5EDFFFF')
    assign('blue-4', overrides.blue4, '#7CA4FFFF')
    assign('blue-6', overrides.blue6, '#1C64FDFF')
    assign('blue-7', overrides.blue7, '#164ED1FF')
    assign('blue-9', overrides.blue9, '#0F3285FF')
    assign('border-strong', overrides.borderStrong, tokens['coolgrey-5'])
    assign('button-danger-bg', overrides.buttonDangerBg, tokens['danger-main'])
    assign('red-4', overrides.red4, '#FFA8A8FF')
    assign('danger-clicked', overrides.dangerClicked, tokens['red-4'])
    assign('button-danger-bg-active', overrides.buttonDangerBgActive, tokens['danger-clicked'])
    assign('button-danger-color', overrides.buttonDangerColor, tokens['danger-main'])
    assign('button-danger-color-active', overrides.buttonDangerColorActive, tokens['danger-clicked'])
    assign('filled-zero', overrides.filledZero, tokens['base-transparent'])
    assign('button-danger-plain-bg', overrides.buttonDangerPlainBg, tokens['filled-zero'])
    assign('red-10', overrides.red10, '#790909FF')
    assign('danger-surface', overrides.dangerSurface, tokens['red-10'])
    assign('button-danger-plain-bg-active', overrides.buttonDangerPlainBgActive, tokens['danger-surface'])
    assign('button-danger-plain-border', overrides.buttonDangerPlainBorder, tokens['danger-main'])
    assign('button-danger-plain-border-active', overrides.buttonDangerPlainBorderActive, tokens['danger-clicked'])
    assign('button-danger-soft-bg', overrides.buttonDangerSoftBg, tokens['danger-surface'])
    assign('red-9', overrides.red9, '#A01515FF')
    assign('danger-particular', overrides.dangerParticular, tokens['red-9'])
    assign('button-danger-soft-bg-active', overrides.buttonDangerSoftBgActive, tokens['danger-particular'])
    assign('opacity-disabled', overrides.opacityDisabled, '0.4')
    assign('button-disabled', overrides.buttonDisabled, tokens['opacity-disabled'])
    assign('typography-body-size-extra-large', overrides.typographyBodySizeExtraLarge, tokens['n-16'])
    assign('button-font-size-large', overrides.buttonFontSizeLarge, tokens['typography-body-size-extra-large'])
    assign('button-font-size-medium', overrides.buttonFontSizeMedium, tokens['typography-body-size-extra-large'])
    assign('button-font-size-mini', overrides.buttonFontSizeMini, tokens['typography-body-size-main'])
    assign('button-font-size-small', overrides.buttonFontSizeSmall, tokens['typography-body-size-main'])
    assign('n-44', overrides.n44, '44px')
    assign('button-height-large', overrides.buttonHeightLarge, tokens['n-44'])
    assign('n-40', overrides.n40, '40px')
    assign('button-height-medium', overrides.buttonHeightMedium, tokens['n-40'])
    assign('button-height-mini', overrides.buttonHeightMini, tokens['n-28'])
    assign('n-32', overrides.n32, '32px')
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
    assign('spacing-extra-tight', overrides.spacingExtraTight, tokens['n-6'])
    assign('button-loading-spacing', overrides.buttonLoadingSpacing, tokens['spacing-extra-tight'])
    assign('button-main-color', overrides.buttonMainColor, tokens['text-white'])
    assign('button-only-icon-padding-large', overrides.buttonOnlyIconPaddingLarge, tokens['padding-main'])
    assign('padding-tight', overrides.paddingTight, tokens['n-8'])
    assign('button-only-icon-padding-medium', overrides.buttonOnlyIconPaddingMedium, tokens['padding-tight'])
    assign('button-only-icon-padding-mini', overrides.buttonOnlyIconPaddingMini, tokens['padding-super-tight'])
    assign('padding-extra-tight', overrides.paddingExtraTight, tokens['n-6'])
    assign('button-only-icon-padding-small', overrides.buttonOnlyIconPaddingSmall, tokens['padding-extra-tight'])
    assign('padding-super-loose', overrides.paddingSuperLoose, tokens['n-20'])
    assign('button-padding-large', overrides.buttonPaddingLarge, tokens['padding-zero'] + ' ' + tokens['padding-super-loose'])
    assign('button-padding-medium', overrides.buttonPaddingMedium, tokens['padding-zero'] + ' ' + tokens['padding-extra-loose'])
    assign('button-padding-mini', overrides.buttonPaddingMini, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
    assign('button-padding-small', overrides.buttonPaddingSmall, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
    assign('button-primary-bg', overrides.buttonPrimaryBg, tokens['primary-6'])
    assign('primary-7', overrides.primary7, tokens['blue-4'])
    assign('button-primary-bg-active', overrides.buttonPrimaryBgActive, tokens['primary-7'])
    assign('button-primary-color', overrides.buttonPrimaryColor, tokens['primary-6'])
    assign('button-primary-color-active', overrides.buttonPrimaryColorActive, tokens['primary-7'])
    assign('button-primary-plain-bg', overrides.buttonPrimaryPlainBg, tokens['filled-zero'])
    assign('primary-1', overrides.primary1, tokens['blue-10'])
    assign('button-primary-plain-bg-active', overrides.buttonPrimaryPlainBgActive, tokens['primary-1'])
    assign('button-primary-plain-border', overrides.buttonPrimaryPlainBorder, tokens['primary-6'])
    assign('button-primary-plain-border-active', overrides.buttonPrimaryPlainBorderActive, tokens['primary-7'])
    assign('button-primary-soft-bg', overrides.buttonPrimarySoftBg, tokens['primary-1'])
    assign('primary-2', overrides.primary2, tokens['blue-9'])
    assign('button-primary-soft-bg-active', overrides.buttonPrimarySoftBgActive, tokens['primary-2'])
    assign('button-radius-full', overrides.buttonRadiusFull, tokens['radius-full'])
    assign('button-radius-main', overrides.buttonRadiusMain, tokens['radius-main'])
    assign('n-22', overrides.n22, '22px')
    assign('button-size-icon-large', overrides.buttonSizeIconLarge, tokens['n-22'])
    assign('button-size-icon-medium', overrides.buttonSizeIconMedium, tokens['n-20'])
    assign('button-size-icon-mini', overrides.buttonSizeIconMini, tokens['n-14'])
    assign('button-size-icon-small', overrides.buttonSizeIconSmall, tokens['n-16'])
    assign('button-spacing-block', overrides.buttonSpacingBlock, tokens['spacing-tight'])
    assign('button-spacing-large', overrides.buttonSpacingLarge, tokens['spacing-extra-tight'])
    assign('button-spacing-medium', overrides.buttonSpacingMedium, tokens['spacing-extra-tight'])
    assign('spacing-super-tight', overrides.spacingSuperTight, tokens['n-4'])
    assign('button-spacing-mini', overrides.buttonSpacingMini, tokens['spacing-super-tight'])
    assign('button-spacing-small', overrides.buttonSpacingSmall, tokens['spacing-super-tight'])
    assign('button-success-bg', overrides.buttonSuccessBg, tokens['success-main'])
    assign('green-4', overrides.green4, '#88DBC3FF')
    assign('success-clicked', overrides.successClicked, tokens['green-4'])
    assign('button-success-bg-active', overrides.buttonSuccessBgActive, tokens['success-clicked'])
    assign('button-success-color', overrides.buttonSuccessColor, tokens['success-main'])
    assign('button-success-color-active', overrides.buttonSuccessColorActive, tokens['success-clicked'])
    assign('button-success-plain-bg', overrides.buttonSuccessPlainBg, tokens['filled-zero'])
    assign('green-10', overrides.green10, '#04251BFF')
    assign('success-surface', overrides.successSurface, tokens['green-10'])
    assign('button-success-plain-bg-active', overrides.buttonSuccessPlainBgActive, tokens['success-surface'])
    assign('button-success-plain-border', overrides.buttonSuccessPlainBorder, tokens['success-main'])
    assign('button-success-plain-border-active', overrides.buttonSuccessPlainBorderActive, tokens['success-clicked'])
    assign('button-success-soft-bg', overrides.buttonSuccessSoftBg, tokens['success-surface'])
    assign('green-9', overrides.green9, '#074A36FF')
    assign('success-particular', overrides.successParticular, tokens['green-9'])
    assign('button-success-soft-bg-active', overrides.buttonSuccessSoftBgActive, tokens['success-particular'])
    assign('button-warning-bg', overrides.buttonWarningBg, tokens['warning-main'])
    assign('orange-4', overrides.orange4, '#FFC078FF')
    assign('warning-clicked', overrides.warningClicked, tokens['orange-4'])
    assign('button-warning-bg-active', overrides.buttonWarningBgActive, tokens['warning-clicked'])
    assign('button-warning-color', overrides.buttonWarningColor, tokens['warning-main'])
    assign('button-warning-color-active', overrides.buttonWarningColorActive, tokens['warning-clicked'])
    assign('button-warning-plain-bg', overrides.buttonWarningPlainBg, tokens['filled-zero'])
    assign('orange-10', overrides.orange10, '#592503FF')
    assign('warning-surface', overrides.warningSurface, tokens['orange-10'])
    assign('button-warning-plain-bg-active', overrides.buttonWarningPlainBgActive, tokens['warning-surface'])
    assign('button-warning-plain-border', overrides.buttonWarningPlainBorder, tokens['warning-main'])
    assign('button-warning-plain-border-active', overrides.buttonWarningPlainBorderActive, tokens['warning-clicked'])
    assign('button-warning-soft-bg', overrides.buttonWarningSoftBg, tokens['warning-surface'])
    assign('orange-9', overrides.orange9, '#813604FF')
    assign('warning-particular', overrides.warningParticular, tokens['orange-9'])
    assign('button-warning-soft-bg-active', overrides.buttonWarningSoftBgActive, tokens['warning-particular'])
    assign('coolgrey-2', overrides.coolgrey2, '#F2F3F5FF')
    assign('coolgrey-4', overrides.coolgrey4, '#C9CBD4FF')
    assign('green-1', overrides.green1, '#F3FBF9FF')
    assign('green-2', overrides.green2, '#E7F8F3FF')
    assign('green-6', overrides.green6, '#12B886FF')
    assign('green-7', overrides.green7, '#0F956CFF')
    assign('orange-1', overrides.orange1, '#FFF6EBFF')
    assign('orange-2', overrides.orange2, '#FFE8CCFF')
    assign('orange-6', overrides.orange6, '#F57F00FF')
    assign('orange-7', overrides.orange7, '#D05706FF')
    assign('red-1', overrides.red1, '#FFF5F5FF')
    assign('red-2', overrides.red2, '#FFE3E3FF')
    assign('red-6', overrides.red6, '#F14646FF')
    assign('red-7', overrides.red7, '#DC2C2CFF')
  } else {
    assign('base-white', overrides.baseWhite, '#FFFFFFFF')
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
    assign('text-main', overrides.textMain, tokens['coolgrey-10'])
    assign('n-16', overrides.n16, '16px')
    assign('padding-extra-loose', overrides.paddingExtraLoose, tokens['n-16'])
    assign('n-12', overrides.n12, '12px')
    assign('padding-loose', overrides.paddingLoose, tokens['n-12'])
    assign('coolgrey-2', overrides.coolgrey2, '#F2F3F5FF')
    assign('filled-content', overrides.filledContent, tokens['coolgrey-2'])
    assign('coolgrey-8', overrides.coolgrey8, '#4E5369FF')
    assign('n-14', overrides.n14, '14px')
    assign('typography-body-size-main', overrides.typographyBodySizeMain, tokens['n-14'])
    assign('n-20', overrides.n20, '20px')
    assign('n-8', overrides.n8, '8px')
    assign('spacing-tight', overrides.spacingTight, tokens['n-8'])
    assign('coolgrey-4', overrides.coolgrey4, '#C9CBD4FF')
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
    assign('filled-bottom', overrides.filledBottom, tokens['coolgrey-1'])
    assign('n-4', overrides.n4, '4px')
    assign('radius-main', overrides.radiusMain, tokens['n-4'])
    assign('n-0', overrides.n0, '0px')
    assign('n-10', overrides.n10, '10px')
    assign('padding-main', overrides.paddingMain, tokens['n-10'])
    assign('padding-zero', overrides.paddingZero, tokens['n-0'])
    assign('coolgrey-3', overrides.coolgrey3, '#E5E6EBFF')
    assign('filled-strong', overrides.filledStrong, tokens['coolgrey-3'])
    assign('n-full', overrides.nFull, '9999px')
    assign('radius-full', overrides.radiusFull, tokens['n-full'])
    assign('n-28', overrides.n28, '28px')
    assign('border-main', overrides.borderMain, tokens['coolgrey-3'])
    assign('text-white', overrides.textWhite, tokens['base-white'])
    assign('red-6', overrides.red6, '#F14646FF')
    assign('danger-main', overrides.dangerMain, tokens['red-6'])
    assign('n-6', overrides.n6, '6px')
    assign('text-secondary', overrides.textSecondary, tokens['coolgrey-8'])
    assign('padding-super-tight', overrides.paddingSuperTight, tokens['n-4'])
    assign('blue-6', overrides.blue6, '#1C64FDFF')
    assign('primary-6', overrides.primary6, tokens['blue-6'])
    assign('green-6', overrides.green6, '#12B886FF')
    assign('success-main', overrides.successMain, tokens['green-6'])
    assign('orange-6', overrides.orange6, '#F57F00FF')
    assign('warning-main', overrides.warningMain, tokens['orange-6'])
    assign('base-transparent', overrides.baseTransparent, 'transparent')
    assign('blue-1', overrides.blue1, '#F5F8FFFF')
    assign('blue-10', overrides.blue10, '#0A235CFF')
    assign('blue-2', overrides.blue2, '#E5EDFFFF')
    assign('blue-4', overrides.blue4, '#7CA4FFFF')
    assign('blue-5', overrides.blue5, '#4480FFFF')
    assign('blue-7', overrides.blue7, '#164ED1FF')
    assign('blue-9', overrides.blue9, '#0F3285FF')
    assign('border-strong', overrides.borderStrong, tokens['coolgrey-4'])
    assign('button-danger-bg', overrides.buttonDangerBg, tokens['danger-main'])
    assign('red-7', overrides.red7, '#DC2C2CFF')
    assign('danger-clicked', overrides.dangerClicked, tokens['red-7'])
    assign('button-danger-bg-active', overrides.buttonDangerBgActive, tokens['danger-clicked'])
    assign('button-danger-color', overrides.buttonDangerColor, tokens['danger-main'])
    assign('button-danger-color-active', overrides.buttonDangerColorActive, tokens['danger-clicked'])
    assign('filled-zero', overrides.filledZero, tokens['base-transparent'])
    assign('button-danger-plain-bg', overrides.buttonDangerPlainBg, tokens['filled-zero'])
    assign('red-1', overrides.red1, '#FFF5F5FF')
    assign('danger-surface', overrides.dangerSurface, tokens['red-1'])
    assign('button-danger-plain-bg-active', overrides.buttonDangerPlainBgActive, tokens['danger-surface'])
    assign('button-danger-plain-border', overrides.buttonDangerPlainBorder, tokens['danger-main'])
    assign('button-danger-plain-border-active', overrides.buttonDangerPlainBorderActive, tokens['danger-clicked'])
    assign('button-danger-soft-bg', overrides.buttonDangerSoftBg, tokens['danger-surface'])
    assign('red-2', overrides.red2, '#FFE3E3FF')
    assign('danger-particular', overrides.dangerParticular, tokens['red-2'])
    assign('button-danger-soft-bg-active', overrides.buttonDangerSoftBgActive, tokens['danger-particular'])
    assign('opacity-disabled', overrides.opacityDisabled, '0.4')
    assign('button-disabled', overrides.buttonDisabled, tokens['opacity-disabled'])
    assign('typography-body-size-extra-large', overrides.typographyBodySizeExtraLarge, tokens['n-16'])
    assign('button-font-size-large', overrides.buttonFontSizeLarge, tokens['typography-body-size-extra-large'])
    assign('button-font-size-medium', overrides.buttonFontSizeMedium, tokens['typography-body-size-extra-large'])
    assign('button-font-size-mini', overrides.buttonFontSizeMini, tokens['typography-body-size-main'])
    assign('button-font-size-small', overrides.buttonFontSizeSmall, tokens['typography-body-size-main'])
    assign('n-44', overrides.n44, '44px')
    assign('button-height-large', overrides.buttonHeightLarge, tokens['n-44'])
    assign('n-40', overrides.n40, '40px')
    assign('button-height-medium', overrides.buttonHeightMedium, tokens['n-40'])
    assign('button-height-mini', overrides.buttonHeightMini, tokens['n-28'])
    assign('n-32', overrides.n32, '32px')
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
    assign('spacing-extra-tight', overrides.spacingExtraTight, tokens['n-6'])
    assign('button-loading-spacing', overrides.buttonLoadingSpacing, tokens['spacing-extra-tight'])
    assign('button-main-color', overrides.buttonMainColor, tokens['text-white'])
    assign('button-only-icon-padding-large', overrides.buttonOnlyIconPaddingLarge, tokens['padding-main'])
    assign('padding-tight', overrides.paddingTight, tokens['n-8'])
    assign('button-only-icon-padding-medium', overrides.buttonOnlyIconPaddingMedium, tokens['padding-tight'])
    assign('button-only-icon-padding-mini', overrides.buttonOnlyIconPaddingMini, tokens['padding-super-tight'])
    assign('padding-extra-tight', overrides.paddingExtraTight, tokens['n-6'])
    assign('button-only-icon-padding-small', overrides.buttonOnlyIconPaddingSmall, tokens['padding-extra-tight'])
    assign('padding-super-loose', overrides.paddingSuperLoose, tokens['n-20'])
    assign('button-padding-large', overrides.buttonPaddingLarge, tokens['padding-zero'] + ' ' + tokens['padding-super-loose'])
    assign('button-padding-medium', overrides.buttonPaddingMedium, tokens['padding-zero'] + ' ' + tokens['padding-extra-loose'])
    assign('button-padding-mini', overrides.buttonPaddingMini, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
    assign('button-padding-small', overrides.buttonPaddingSmall, tokens['padding-zero'] + ' ' + tokens['padding-loose'])
    assign('button-primary-bg', overrides.buttonPrimaryBg, tokens['primary-6'])
    assign('primary-7', overrides.primary7, tokens['blue-7'])
    assign('button-primary-bg-active', overrides.buttonPrimaryBgActive, tokens['primary-7'])
    assign('button-primary-color', overrides.buttonPrimaryColor, tokens['primary-6'])
    assign('button-primary-color-active', overrides.buttonPrimaryColorActive, tokens['primary-7'])
    assign('button-primary-plain-bg', overrides.buttonPrimaryPlainBg, tokens['filled-zero'])
    assign('primary-1', overrides.primary1, tokens['blue-1'])
    assign('button-primary-plain-bg-active', overrides.buttonPrimaryPlainBgActive, tokens['primary-1'])
    assign('button-primary-plain-border', overrides.buttonPrimaryPlainBorder, tokens['primary-6'])
    assign('button-primary-plain-border-active', overrides.buttonPrimaryPlainBorderActive, tokens['primary-7'])
    assign('button-primary-soft-bg', overrides.buttonPrimarySoftBg, tokens['primary-1'])
    assign('primary-2', overrides.primary2, tokens['blue-2'])
    assign('button-primary-soft-bg-active', overrides.buttonPrimarySoftBgActive, tokens['primary-2'])
    assign('button-radius-full', overrides.buttonRadiusFull, tokens['radius-full'])
    assign('button-radius-main', overrides.buttonRadiusMain, tokens['radius-main'])
    assign('n-22', overrides.n22, '22px')
    assign('button-size-icon-large', overrides.buttonSizeIconLarge, tokens['n-22'])
    assign('button-size-icon-medium', overrides.buttonSizeIconMedium, tokens['n-20'])
    assign('button-size-icon-mini', overrides.buttonSizeIconMini, tokens['n-14'])
    assign('button-size-icon-small', overrides.buttonSizeIconSmall, tokens['n-16'])
    assign('button-spacing-block', overrides.buttonSpacingBlock, tokens['spacing-tight'])
    assign('button-spacing-large', overrides.buttonSpacingLarge, tokens['spacing-extra-tight'])
    assign('button-spacing-medium', overrides.buttonSpacingMedium, tokens['spacing-extra-tight'])
    assign('spacing-super-tight', overrides.spacingSuperTight, tokens['n-4'])
    assign('button-spacing-mini', overrides.buttonSpacingMini, tokens['spacing-super-tight'])
    assign('button-spacing-small', overrides.buttonSpacingSmall, tokens['spacing-super-tight'])
    assign('button-success-bg', overrides.buttonSuccessBg, tokens['success-main'])
    assign('green-7', overrides.green7, '#0F956CFF')
    assign('success-clicked', overrides.successClicked, tokens['green-7'])
    assign('button-success-bg-active', overrides.buttonSuccessBgActive, tokens['success-clicked'])
    assign('button-success-color', overrides.buttonSuccessColor, tokens['success-main'])
    assign('button-success-color-active', overrides.buttonSuccessColorActive, tokens['success-clicked'])
    assign('button-success-plain-bg', overrides.buttonSuccessPlainBg, tokens['filled-zero'])
    assign('green-1', overrides.green1, '#F3FBF9FF')
    assign('success-surface', overrides.successSurface, tokens['green-1'])
    assign('button-success-plain-bg-active', overrides.buttonSuccessPlainBgActive, tokens['success-surface'])
    assign('button-success-plain-border', overrides.buttonSuccessPlainBorder, tokens['success-main'])
    assign('button-success-plain-border-active', overrides.buttonSuccessPlainBorderActive, tokens['success-clicked'])
    assign('button-success-soft-bg', overrides.buttonSuccessSoftBg, tokens['success-surface'])
    assign('green-2', overrides.green2, '#E7F8F3FF')
    assign('success-particular', overrides.successParticular, tokens['green-2'])
    assign('button-success-soft-bg-active', overrides.buttonSuccessSoftBgActive, tokens['success-particular'])
    assign('button-warning-bg', overrides.buttonWarningBg, tokens['warning-main'])
    assign('orange-7', overrides.orange7, '#D05706FF')
    assign('warning-clicked', overrides.warningClicked, tokens['orange-7'])
    assign('button-warning-bg-active', overrides.buttonWarningBgActive, tokens['warning-clicked'])
    assign('button-warning-color', overrides.buttonWarningColor, tokens['warning-main'])
    assign('button-warning-color-active', overrides.buttonWarningColorActive, tokens['warning-clicked'])
    assign('button-warning-plain-bg', overrides.buttonWarningPlainBg, tokens['filled-zero'])
    assign('orange-1', overrides.orange1, '#FFF6EBFF')
    assign('warning-surface', overrides.warningSurface, tokens['orange-1'])
    assign('button-warning-plain-bg-active', overrides.buttonWarningPlainBgActive, tokens['warning-surface'])
    assign('button-warning-plain-border', overrides.buttonWarningPlainBorder, tokens['warning-main'])
    assign('button-warning-plain-border-active', overrides.buttonWarningPlainBorderActive, tokens['warning-clicked'])
    assign('button-warning-soft-bg', overrides.buttonWarningSoftBg, tokens['warning-surface'])
    assign('orange-2', overrides.orange2, '#FFE8CCFF')
    assign('warning-particular', overrides.warningParticular, tokens['orange-2'])
    assign('button-warning-soft-bg-active', overrides.buttonWarningSoftBgActive, tokens['warning-particular'])
    assign('coolgrey-5', overrides.coolgrey5, '#A9ACB8FF')
    assign('coolgrey-7', overrides.coolgrey7, '#6B7085FF')
    assign('coolgrey-9', overrides.coolgrey9, '#272B3BFF')
    assign('green-10', overrides.green10, '#04251BFF')
    assign('green-4', overrides.green4, '#88DBC3FF')
    assign('green-5', overrides.green5, '#59CDAAFF')
    assign('green-9', overrides.green9, '#074A36FF')
    assign('orange-10', overrides.orange10, '#592503FF')
    assign('orange-4', overrides.orange4, '#FFC078FF')
    assign('orange-5', overrides.orange5, '#FFA94DFF')
    assign('orange-9', overrides.orange9, '#813604FF')
    assign('red-10', overrides.red10, '#790909FF')
    assign('red-4', overrides.red4, '#FFA8A8FF')
    assign('red-5', overrides.red5, '#FB7C7CFF')
    assign('red-9', overrides.red9, '#A01515FF')
  }
  return tokens
}
