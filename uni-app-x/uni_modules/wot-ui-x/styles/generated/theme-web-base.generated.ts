// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
export const webBaseTokenNames = [
  'base-black',
  'base-transparent',
  'base-white',
  'blue-1',
  'blue-10',
  'blue-2',
  'blue-3',
  'blue-4',
  'blue-5',
  'blue-6',
  'blue-7',
  'blue-8',
  'blue-9',
  'border-light',
  'border-main',
  'border-strong',
  'border-white',
  'classifyapplication-yellow-content',
  'coolgrey-1',
  'coolgrey-10',
  'coolgrey-2',
  'coolgrey-3',
  'coolgrey-4',
  'coolgrey-5',
  'coolgrey-6',
  'coolgrey-7',
  'coolgrey-8',
  'coolgrey-9',
  'cyan-1',
  'cyan-6',
  'danger-clicked',
  'danger-main',
  'danger-particular',
  'danger-surface',
  'feedback-hover',
  'filled-bottom',
  'filled-content',
  'filled-extra-strong',
  'filled-oppo',
  'filled-strong',
  'filled-zero',
  'font-weight-medium',
  'font-weight-regular',
  'font-weight-semibold',
  'green-1',
  'green-10',
  'green-2',
  'green-4',
  'green-5',
  'green-6',
  'green-7',
  'green-9',
  'icon-auxiliary',
  'icon-disabled',
  'icon-main',
  'icon-secondary',
  'icon-white',
  'lightblue-1',
  'lightblue-6',
  'n-0',
  'n-05',
  'n-1',
  'n-10',
  'n-11',
  'n-12',
  'n-14',
  'n-15',
  'n-16',
  'n-18',
  'n-2',
  'n-20',
  'n-22',
  'n-24',
  'n-248',
  'n-26',
  'n-28',
  'n-3',
  'n-32',
  'n-34',
  'n-36',
  'n-375',
  'n-4',
  'n-40',
  'n-44',
  'n-48',
  'n-50',
  'n-52',
  'n-56',
  'n-6',
  'n-60',
  'n-64',
  'n-8',
  'n-88',
  'n-9',
  'n-98',
  'n-full',
  'opac-10_85',
  'opac-1_02',
  'opac-2_04',
  'opac-3_08',
  'opac-4_15',
  'opac-5_20',
  'opac-7_45',
  'opac-7_55',
  'opac-9_75',
  'opacfilled-main-cover',
  'opacfilled-tooltip-toast-cover',
  'opacity-backdrop',
  'opacity-dimmer',
  'opacity-disabled',
  'opacwhite-10_85',
  'opacwhite-2_04',
  'opacwhite-5_20',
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
  'padding-ultra-loose',
  'padding-ultra-tight',
  'padding-zero',
  'pink-1',
  'pink-6',
  'primary-1',
  'primary-2',
  'primary-3',
  'primary-5',
  'primary-6',
  'primary-7',
  'purple-1',
  'purple-6',
  'radius-full',
  'radius-large',
  'radius-main',
  'radius-small',
  'radius-super-large',
  'radius-zero',
  'red-1',
  'red-10',
  'red-2',
  'red-4',
  'red-5',
  'red-6',
  'red-7',
  'red-9',
  'spacing-extra-loose',
  'spacing-extra-spacious',
  'spacing-extra-tight',
  'spacing-loose',
  'spacing-main',
  'spacing-super-loose',
  'spacing-super-tight',
  'spacing-tight',
  'spacing-ultra-loose',
  'spacing-ultra-tight',
  'spacing-zero',
  'stroke-bold',
  'stroke-light',
  'stroke-main',
  'success-clicked',
  'success-main',
  'success-particular',
  'success-surface',
  'text-auxiliary',
  'text-disabled',
  'text-main',
  'text-placeholder',
  'text-secondary',
  'text-white',
  'typography-body-font-weight-strong',
  'typography-body-line-height-size-extra-large',
  'typography-body-line-height-size-large',
  'typography-body-line-height-size-main',
  'typography-body-line-height-size-ultra-large',
  'typography-body-size-extra-large',
  'typography-body-size-large',
  'typography-body-size-main',
  'typography-body-size-ultra-large',
  'typography-label-line-height-size-extra-small',
  'typography-label-line-height-size-large',
  'typography-label-line-height-size-main',
  'typography-label-line-height-size-small',
  'typography-label-size-extra-small',
  'typography-label-size-large',
  'typography-label-size-main',
  'typography-label-size-small',
  'typography-title-font-weight-main',
  'typography-title-line-height-size-extra-large',
  'typography-title-line-height-size-large',
  'typography-title-line-height-size-main',
  'typography-title-size-extra-large',
  'typography-title-size-large',
  'typography-title-size-main',
  'volcano-1',
  'volcano-6',
  'warning-clicked',
  'warning-main',
  'warning-particular',
  'warning-surface',
  'yellow-5',
  'yellow-6'
] as const
export type WebBaseToken = (typeof webBaseTokenNames)[number]
export type WebBaseTheme = Record<WebBaseToken, string>
export function resolveWebBaseTheme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): WebBaseTheme {
  const tokens = {} as WebBaseTheme
  const assign = (key: WebBaseToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  const dark = mode === 'dark'
  if (dark) {
    assign('base-black', overrides.baseBlack, '#000000FF')
  } else {
    assign('base-white', overrides.baseWhite, '#FFFFFFFF')
  }
  assign('filled-oppo', overrides.filledOppo, dark ? tokens['base-black'] : tokens['base-white'])
  if (dark) {
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
  } else {
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
  }
  assign('text-main', overrides.textMain, dark ? tokens['coolgrey-1'] : tokens['coolgrey-10'])
  assign('n-18', overrides.n18, '18px')
  assign('typography-title-size-main', overrides.typographyTitleSizeMain, tokens['n-18'])
  assign('n-26', overrides.n26, '26px')
  assign('typography-title-line-height-size-main', overrides.typographyTitleLineHeightSizeMain, tokens['n-26'])
  assign('n-16', overrides.n16, '16px')
  assign('padding-extra-loose', overrides.paddingExtraLoose, tokens['n-16'])
  assign('n-12', overrides.n12, '12px')
  assign('padding-loose', overrides.paddingLoose, tokens['n-12'])
  if (dark) {
    assign('coolgrey-9', overrides.coolgrey9, '#272B3BFF')
  } else {
    assign('coolgrey-2', overrides.coolgrey2, '#F2F3F5FF')
  }
  assign('filled-content', overrides.filledContent, dark ? tokens['coolgrey-9'] : tokens['coolgrey-2'])
  if (dark) {
    assign('coolgrey-3', overrides.coolgrey3, '#E5E6EBFF')
  } else {
    assign('coolgrey-8', overrides.coolgrey8, '#4E5369FF')
  }
  assign('icon-secondary', overrides.iconSecondary, dark ? tokens['coolgrey-3'] : tokens['coolgrey-8'])
  assign('n-24', overrides.n24, '24px')
  assign('spacing-loose', overrides.spacingLoose, tokens['n-12'])
  if (dark) {
    assign('coolgrey-5', overrides.coolgrey5, '#A9ACB8FF')
  } else {
    assign('coolgrey-6', overrides.coolgrey6, '#868A9CFF')
  }
  assign('text-auxiliary', overrides.textAuxiliary, dark ? tokens['coolgrey-5'] : tokens['coolgrey-6'])
  assign('n-14', overrides.n14, '14px')
  assign('typography-body-size-main', overrides.typographyBodySizeMain, tokens['n-14'])
  assign('n-20', overrides.n20, '20px')
  assign('typography-body-line-height-size-main', overrides.typographyBodyLineHeightSizeMain, tokens['n-20'])
  assign('n-8', overrides.n8, '8px')
  assign('spacing-tight', overrides.spacingTight, tokens['n-8'])
  if (dark) {
    assign('coolgrey-7', overrides.coolgrey7, '#6B7085FF')
  } else {
    assign('coolgrey-4', overrides.coolgrey4, '#C9CBD4FF')
  }
  assign('text-disabled', overrides.textDisabled, dark ? tokens['coolgrey-7'] : tokens['coolgrey-4'])
  if (dark) {
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
  } else {
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
  }
  assign('filled-bottom', overrides.filledBottom, dark ? tokens['coolgrey-10'] : tokens['coolgrey-1'])
  assign('n-4', overrides.n4, '4px')
  assign('radius-main', overrides.radiusMain, tokens['n-4'])
  assign('n-0', overrides.n0, '0px')
  assign('spacing-zero', overrides.spacingZero, tokens['n-0'])
  assign('n-10', overrides.n10, '10px')
  assign('padding-main', overrides.paddingMain, tokens['n-10'])
  assign('padding-zero', overrides.paddingZero, tokens['n-0'])
  assign('typography-label-size-main', overrides.typographyLabelSizeMain, tokens['n-12'])
  assign('typography-label-line-height-size-main', overrides.typographyLabelLineHeightSizeMain, tokens['n-18'])
  assign('n-88', overrides.n88, '88px')
  assign('radius-large', overrides.radiusLarge, tokens['n-8'])
  assign('font-weight-medium', overrides.fontWeightMedium, '600')
  assign('n-56', overrides.n56, '56px')
  if (dark) {
    assign('coolgrey-8', overrides.coolgrey8, '#4E5369FF')
  } else {
    assign('coolgrey-3', overrides.coolgrey3, '#E5E6EBFF')
  }
  assign('filled-strong', overrides.filledStrong, dark ? tokens['coolgrey-8'] : tokens['coolgrey-3'])
  assign('n-full', overrides.nFull, '9999px')
  assign('radius-full', overrides.radiusFull, tokens['n-full'])
  assign('typography-title-size-large', overrides.typographyTitleSizeLarge, tokens['n-20'])
  assign('typography-title-size-extra-large', overrides.typographyTitleSizeExtraLarge, tokens['n-24'])
  assign('typography-body-font-weight-strong', overrides.typographyBodyFontWeightStrong, tokens['font-weight-medium'])
  assign('icon-auxiliary', overrides.iconAuxiliary, dark ? tokens['coolgrey-5'] : tokens['coolgrey-6'])
  assign('n-28', overrides.n28, '28px')
  assign('typography-title-line-height-size-large', overrides.typographyTitleLineHeightSizeLarge, tokens['n-28'])
  assign('n-34', overrides.n34, '34px')
  assign('typography-title-line-height-size-extra-large', overrides.typographyTitleLineHeightSizeExtraLarge, tokens['n-34'])
  assign('n-48', overrides.n48, '48px')
  assign('n-36', overrides.n36, '36px')
  assign('border-main', overrides.borderMain, dark ? tokens['coolgrey-7'] : tokens['coolgrey-3'])
  assign('icon-main', overrides.iconMain, dark ? tokens['coolgrey-1'] : tokens['coolgrey-10'])
  if (dark) {
    assign('base-white', overrides.baseWhite, '#FFFFFFFF')
  }
  assign('border-white', overrides.borderWhite, tokens['base-white'])
  assign('radius-zero', overrides.radiusZero, tokens['n-0'])
  assign('text-white', overrides.textWhite, tokens['base-white'])
  if (dark) {
    assign('red-5', overrides.red5, '#FB7C7CFF')
  } else {
    assign('red-6', overrides.red6, '#F14646FF')
  }
  assign('danger-main', overrides.dangerMain, dark ? tokens['red-5'] : tokens['red-6'])
  assign('n-6', overrides.n6, '6px')
  assign('typography-label-size-extra-small', overrides.typographyLabelSizeExtraSmall, tokens['n-10'])
  assign('text-secondary', overrides.textSecondary, dark ? tokens['coolgrey-3'] : tokens['coolgrey-8'])
  assign('typography-label-line-height-size-extra-small', overrides.typographyLabelLineHeightSizeExtraSmall, tokens['n-16'])
  assign('padding-super-tight', overrides.paddingSuperTight, tokens['n-4'])
  if (dark) {
    assign('blue-5', overrides.blue5, '#4480FFFF')
  } else {
    assign('blue-6', overrides.blue6, '#1C64FDFF')
  }
  assign('primary-6', overrides.primary6, dark ? tokens['blue-5'] : tokens['blue-6'])
  if (dark) {
    assign('green-5', overrides.green5, '#59CDAAFF')
  } else {
    assign('green-6', overrides.green6, '#12B886FF')
  }
  assign('success-main', overrides.successMain, dark ? tokens['green-5'] : tokens['green-6'])
  if (dark) {
    assign('orange-5', overrides.orange5, '#FFA94DFF')
  } else {
    assign('orange-6', overrides.orange6, '#F57F00FF')
  }
  assign('warning-main', overrides.warningMain, dark ? tokens['orange-5'] : tokens['orange-6'])
  if (!dark) {
    assign('base-black', overrides.baseBlack, '#000000FF')
  }
  assign('base-transparent', overrides.baseTransparent, 'transparent')
  assign('blue-1', overrides.blue1, '#F5F8FFFF')
  assign('blue-10', overrides.blue10, '#0A235CFF')
  assign('blue-2', overrides.blue2, '#E5EDFFFF')
  assign('blue-3', overrides.blue3, '#B8CFFFFF')
  assign('blue-4', overrides.blue4, '#7CA4FFFF')
  if (dark) {
    assign('blue-6', overrides.blue6, '#1C64FDFF')
  } else {
    assign('blue-5', overrides.blue5, '#4480FFFF')
  }
  assign('blue-7', overrides.blue7, '#164ED1FF')
  assign('blue-8', overrides.blue8, '#1341ADFF')
  assign('blue-9', overrides.blue9, '#0F3285FF')
  assign('border-light', overrides.borderLight, dark ? tokens['coolgrey-9'] : tokens['coolgrey-2'])
  assign('border-strong', overrides.borderStrong, dark ? tokens['coolgrey-5'] : tokens['coolgrey-4'])
  if (dark) {
    assign('red-4', overrides.red4, '#FFA8A8FF')
  } else {
    assign('red-7', overrides.red7, '#DC2C2CFF')
  }
  assign('danger-clicked', overrides.dangerClicked, dark ? tokens['red-4'] : tokens['red-7'])
  assign('filled-zero', overrides.filledZero, tokens['base-transparent'])
  if (dark) {
    assign('red-10', overrides.red10, '#790909FF')
  } else {
    assign('red-1', overrides.red1, '#FFF5F5FF')
  }
  assign('danger-surface', overrides.dangerSurface, dark ? tokens['red-10'] : tokens['red-1'])
  if (dark) {
    assign('red-9', overrides.red9, '#A01515FF')
  } else {
    assign('red-2', overrides.red2, '#FFE3E3FF')
  }
  assign('danger-particular', overrides.dangerParticular, dark ? tokens['red-9'] : tokens['red-2'])
  assign('opacity-disabled', overrides.opacityDisabled, '0.4')
  assign('typography-body-size-extra-large', overrides.typographyBodySizeExtraLarge, tokens['n-16'])
  assign('n-44', overrides.n44, '44px')
  assign('n-40', overrides.n40, '40px')
  assign('n-32', overrides.n32, '32px')
  assign('spacing-extra-tight', overrides.spacingExtraTight, tokens['n-6'])
  assign('padding-tight', overrides.paddingTight, tokens['n-8'])
  assign('padding-extra-tight', overrides.paddingExtraTight, tokens['n-6'])
  assign('padding-super-loose', overrides.paddingSuperLoose, tokens['n-20'])
  assign('primary-7', overrides.primary7, dark ? tokens['blue-4'] : tokens['blue-7'])
  assign('primary-1', overrides.primary1, dark ? tokens['blue-10'] : tokens['blue-1'])
  assign('primary-2', overrides.primary2, dark ? tokens['blue-9'] : tokens['blue-2'])
  assign('n-22', overrides.n22, '22px')
  assign('spacing-super-tight', overrides.spacingSuperTight, tokens['n-4'])
  if (dark) {
    assign('green-4', overrides.green4, '#88DBC3FF')
  } else {
    assign('green-7', overrides.green7, '#0F956CFF')
  }
  assign('success-clicked', overrides.successClicked, dark ? tokens['green-4'] : tokens['green-7'])
  if (dark) {
    assign('green-10', overrides.green10, '#04251BFF')
  } else {
    assign('green-1', overrides.green1, '#F3FBF9FF')
  }
  assign('success-surface', overrides.successSurface, dark ? tokens['green-10'] : tokens['green-1'])
  if (dark) {
    assign('green-9', overrides.green9, '#074A36FF')
  } else {
    assign('green-2', overrides.green2, '#E7F8F3FF')
  }
  assign('success-particular', overrides.successParticular, dark ? tokens['green-9'] : tokens['green-2'])
  if (dark) {
    assign('orange-4', overrides.orange4, '#FFC078FF')
  } else {
    assign('orange-7', overrides.orange7, '#D05706FF')
  }
  assign('warning-clicked', overrides.warningClicked, dark ? tokens['orange-4'] : tokens['orange-7'])
  if (dark) {
    assign('orange-10', overrides.orange10, '#592503FF')
  } else {
    assign('orange-1', overrides.orange1, '#FFF6EBFF')
  }
  assign('warning-surface', overrides.warningSurface, dark ? tokens['orange-10'] : tokens['orange-1'])
  if (dark) {
    assign('orange-9', overrides.orange9, '#813604FF')
  } else {
    assign('orange-2', overrides.orange2, '#FFE8CCFF')
  }
  assign('warning-particular', overrides.warningParticular, dark ? tokens['orange-9'] : tokens['orange-2'])
  if (dark) {
    assign('coolgrey-6', overrides.coolgrey6, '#868A9CFF')
  } else {
    assign('coolgrey-5', overrides.coolgrey5, '#A9ACB8FF')
  }
  assign('text-placeholder', overrides.textPlaceholder, dark ? tokens['coolgrey-6'] : tokens['coolgrey-5'])
  assign('typography-body-line-height-size-extra-large', overrides.typographyBodyLineHeightSizeExtraLarge, tokens['n-24'])
  assign('n-1', overrides.n1, '1px')
  assign('stroke-main', overrides.strokeMain, tokens['n-1'])
  assign('spacing-extra-loose', overrides.spacingExtraLoose, tokens['n-16'])
  assign('icon-disabled', overrides.iconDisabled, dark ? tokens['coolgrey-7'] : tokens['coolgrey-4'])
  assign('n-60', overrides.n60, '60px')
  assign('opac-1_02', overrides.opac1_02, '#00000005')
  assign('n-2', overrides.n2, '2px')
  assign('opac-2_04', overrides.opac2_04, '#0000000A')
  assign('n-15', overrides.n15, '15px')
  assign('typography-body-size-large', overrides.typographyBodySizeLarge, tokens['n-15'])
  assign('font-weight-regular', overrides.fontWeightRegular, '400')
  assign('typography-body-line-height-size-large', overrides.typographyBodyLineHeightSizeLarge, tokens['n-22'])
  assign('spacing-ultra-tight', overrides.spacingUltraTight, tokens['n-2'])
  assign('icon-white', overrides.iconWhite, tokens['base-white'])
  assign('n-9', overrides.n9, '9px')
  assign('n-11', overrides.n11, '11px')
  if (dark) {
    assign('yellow-5', overrides.yellow5, '#FBBB3CFF')
  } else {
    assign('yellow-6', overrides.yellow6, '#FAAD14FF')
  }
  assign('classifyapplication-yellow-content', overrides.classifyapplicationYellowContent, dark ? tokens['yellow-5'] : tokens['yellow-6'])
  assign('typography-label-size-large', overrides.typographyLabelSizeLarge, tokens['n-14'])
  assign('typography-label-line-height-size-large', overrides.typographyLabelLineHeightSizeLarge, tokens['n-18'])
  assign('spacing-main', overrides.spacingMain, tokens['n-10'])
  if (dark) {
    assign('coolgrey-2', overrides.coolgrey2, '#F2F3F5FF')
    assign('coolgrey-4', overrides.coolgrey4, '#C9CBD4FF')
  } else {
    assign('coolgrey-7', overrides.coolgrey7, '#6B7085FF')
    assign('coolgrey-9', overrides.coolgrey9, '#272B3BFF')
  }
  assign('typography-body-size-ultra-large', overrides.typographyBodySizeUltraLarge, tokens['n-18'])
  assign('typography-body-line-height-size-ultra-large', overrides.typographyBodyLineHeightSizeUltraLarge, tokens['n-26'])
  assign('cyan-1', overrides.cyan1, '#F4FBFDFF')
  assign('cyan-6', overrides.cyan6, '#22B8CFFF')
  assign('n-05', overrides.n05, '0.5px')
  assign('stroke-light', overrides.strokeLight, tokens['n-05'])
  assign('opac-7_55', overrides.opac7_55, '#0000008C')
  assign('primary-5', overrides.primary5, dark ? tokens['blue-6'] : tokens['blue-5'])
  assign('n-98', overrides.n98, '98px')
  assign('spacing-ultra-loose', overrides.spacingUltraLoose, tokens['n-24'])
  if (dark) {
    assign('opacwhite-2_04', overrides.opacwhite2_04, '#FFFFFF0A')
  }
  assign('feedback-hover', overrides.feedbackHover, dark ? tokens['opacwhite-2_04'] : tokens['opac-2_04'])
  assign('filled-extra-strong', overrides.filledExtraStrong, dark ? tokens['coolgrey-7'] : tokens['coolgrey-4'])
  assign('font-weight-semibold', overrides.fontWeightSemibold, '700')
  assign('typography-label-line-height-size-small', overrides.typographyLabelLineHeightSizeSmall, tokens['n-16'])
  if (dark) {
    assign('green-1', overrides.green1, '#F3FBF9FF')
    assign('green-2', overrides.green2, '#E7F8F3FF')
    assign('green-6', overrides.green6, '#12B886FF')
    assign('green-7', overrides.green7, '#0F956CFF')
  } else {
    assign('green-10', overrides.green10, '#04251BFF')
    assign('green-4', overrides.green4, '#88DBC3FF')
    assign('green-5', overrides.green5, '#59CDAAFF')
    assign('green-9', overrides.green9, '#074A36FF')
  }
  assign('opac-9_75', overrides.opac9_75, '#000000BF')
  assign('typography-title-font-weight-main', overrides.typographyTitleFontWeightMain, tokens['font-weight-medium'])
  assign('stroke-bold', overrides.strokeBold, tokens['n-2'])
  assign('spacing-extra-spacious', overrides.spacingExtraSpacious, tokens['n-32'])
  assign('opac-10_85', overrides.opac10_85, '#000000D9')
  assign('opac-7_45', overrides.opac7_45, '#00000073')
  assign('n-3', overrides.n3, '3px')
  assign('opacity-dimmer', overrides.opacityDimmer, '0.6')
  assign('lightblue-1', overrides.lightblue1, '#E8FBFFFF')
  assign('lightblue-6', overrides.lightblue6, '#1CB2FDFF')
  assign('padding-ultra-tight', overrides.paddingUltraTight, tokens['n-2'])
  assign('n-248', overrides.n248, '248px')
  assign('n-375', overrides.n375, '375px')
  assign('n-50', overrides.n50, '50px')
  assign('n-52', overrides.n52, '52px')
  assign('n-64', overrides.n64, '64px')
  assign('radius-super-large', overrides.radiusSuperLarge, tokens['n-16'])
  assign('opac-3_08', overrides.opac3_08, '#00000014')
  assign('opac-4_15', overrides.opac4_15, '#00000026')
  assign('opac-5_20', overrides.opac5_20, '#00000033')
  assign('opacfilled-main-cover', overrides.opacfilledMainCover, tokens['opac-7_55'])
  assign('opacfilled-tooltip-toast-cover', overrides.opacfilledTooltipToastCover, tokens['opac-9_75'])
  assign('opacity-backdrop', overrides.opacityBackdrop, '0.3')
  assign('opacwhite-10_85', overrides.opacwhite10_85, '#FFFFFFD9')
  if (!dark) {
    assign('opacwhite-2_04', overrides.opacwhite2_04, '#FFFFFF0A')
  }
  assign('opacwhite-5_20', overrides.opacwhite5_20, '#FFFFFF33')
  if (dark) {
    assign('orange-1', overrides.orange1, '#FFF6EBFF')
    assign('orange-2', overrides.orange2, '#FFE8CCFF')
    assign('orange-6', overrides.orange6, '#F57F00FF')
    assign('orange-7', overrides.orange7, '#D05706FF')
  } else {
    assign('orange-10', overrides.orange10, '#592503FF')
    assign('orange-4', overrides.orange4, '#FFC078FF')
    assign('orange-5', overrides.orange5, '#FFA94DFF')
    assign('orange-9', overrides.orange9, '#813604FF')
  }
  assign('padding-ultra-loose', overrides.paddingUltraLoose, tokens['n-24'])
  assign('pink-1', overrides.pink1, '#FFF0F6FF')
  assign('pink-6', overrides.pink6, '#FF357CFF')
  assign('primary-3', overrides.primary3, dark ? tokens['blue-8'] : tokens['blue-3'])
  assign('purple-1', overrides.purple1, '#F9F8FFFF')
  assign('purple-6', overrides.purple6, '#8059F3FF')
  assign('radius-small', overrides.radiusSmall, tokens['n-2'])
  if (dark) {
    assign('red-1', overrides.red1, '#FFF5F5FF')
    assign('red-2', overrides.red2, '#FFE3E3FF')
    assign('red-6', overrides.red6, '#F14646FF')
    assign('red-7', overrides.red7, '#DC2C2CFF')
  } else {
    assign('red-10', overrides.red10, '#790909FF')
    assign('red-4', overrides.red4, '#FFA8A8FF')
    assign('red-5', overrides.red5, '#FB7C7CFF')
    assign('red-9', overrides.red9, '#A01515FF')
  }
  assign('spacing-super-loose', overrides.spacingSuperLoose, tokens['n-20'])
  assign('typography-label-size-small', overrides.typographyLabelSizeSmall, tokens['n-11'])
  assign('volcano-6', overrides.volcano6, '#FD5C1CFF')
  assign('volcano-1', overrides.volcano1, '#FFF2E8FF')
  if (dark) {
    assign('yellow-6', overrides.yellow6, '#FAAD14FF')
  } else {
    assign('yellow-5', overrides.yellow5, '#FBBB3CFF')
  }
  return tokens
}
