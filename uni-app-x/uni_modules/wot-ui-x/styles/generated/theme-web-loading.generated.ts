// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
export const scopeTokenNames = [
  'blue-5',
  'blue-6',
  'loading-color-main',
  'loading-size',
  'loading-spinner-animation-duration',
  'loading-spinner-dot-height',
  'loading-spinner-dot-radius',
  'loading-spinner-dot-width',
  'loading-spinner-dots-dot-radius',
  'loading-spinner-dots-dot-size',
  'loading-spinner-padding',
  'loading-text-font-size',
  'loading-text-line-height',
  'loading-text-spacing',
  'loading-wave-animation-duration',
  'loading-wave-bar-height',
  'loading-wave-bar-radius',
  'loading-wave-bar-width',
  'loading-wave-gap',
  'n-14',
  'n-2',
  'n-20',
  'n-28',
  'n-6',
  'n-full',
  'padding-ultra-tight',
  'primary-6',
  'radius-full',
  'spacing-extra-tight',
  'typography-body-line-height-size-main',
  'typography-body-size-main'
] as const
export type WebLoadingToken = (typeof scopeTokenNames)[number]
export type WebLoadingTheme = Record<WebLoadingToken, string>
const componentNames = new Set<string>([
  'loading-color-main',
  'loading-size',
  'loading-spinner-animation-duration',
  'loading-spinner-dot-height',
  'loading-spinner-dot-radius',
  'loading-spinner-dot-width',
  'loading-spinner-dots-dot-radius',
  'loading-spinner-dots-dot-size',
  'loading-spinner-padding',
  'loading-text-font-size',
  'loading-text-line-height',
  'loading-text-spacing',
  'loading-wave-animation-duration',
  'loading-wave-bar-height',
  'loading-wave-bar-radius',
  'loading-wave-bar-width',
  'loading-wave-gap'
])
const componentAliases: Record<string, string> = {}
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? componentAliases[name] ?? '--wot-' + name : undefined
}
export function resolveWebLoadingTheme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): WebLoadingTheme {
  const tokens = {} as WebLoadingTheme
  const assign = (key: WebLoadingToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  if (mode === 'dark') {
    assign('n-14', overrides.n14, '14px')
    assign('typography-body-size-main', overrides.typographyBodySizeMain, tokens['n-14'])
    assign('n-20', overrides.n20, '20px')
    assign('typography-body-line-height-size-main', overrides.typographyBodyLineHeightSizeMain, tokens['n-20'])
    assign('n-full', overrides.nFull, '9999px')
    assign('radius-full', overrides.radiusFull, tokens['n-full'])
    assign('n-28', overrides.n28, '28px')
    assign('n-6', overrides.n6, '6px')
    assign('blue-5', overrides.blue5, '#4480FFFF')
    assign('primary-6', overrides.primary6, tokens['blue-5'])
    assign('blue-6', overrides.blue6, '#1C64FDFF')
    assign('spacing-extra-tight', overrides.spacingExtraTight, tokens['n-6'])
    assign('n-2', overrides.n2, '2px')
    assign('loading-color-main', overrides.loadingColorMain, tokens['primary-6'])
    assign('loading-size', overrides.loadingSize, tokens['n-28'])
    assign('loading-spinner-animation-duration', overrides.loadingSpinnerAnimationDuration, '0.8s')
    assign('loading-spinner-dot-height', overrides.loadingSpinnerDotHeight, '25%')
    assign('loading-spinner-dot-radius', overrides.loadingSpinnerDotRadius, tokens['radius-full'])
    assign('loading-spinner-dot-width', overrides.loadingSpinnerDotWidth, '10%')
    assign('loading-spinner-dots-dot-radius', overrides.loadingSpinnerDotsDotRadius, tokens['radius-full'])
    assign('loading-spinner-dots-dot-size', overrides.loadingSpinnerDotsDotSize, '20%')
    assign('padding-ultra-tight', overrides.paddingUltraTight, tokens['n-2'])
    assign('loading-spinner-padding', overrides.loadingSpinnerPadding, tokens['padding-ultra-tight'])
    assign('loading-text-font-size', overrides.loadingTextFontSize, tokens['typography-body-size-main'])
    assign('loading-text-line-height', overrides.loadingTextLineHeight, tokens['typography-body-line-height-size-main'])
    assign('loading-text-spacing', overrides.loadingTextSpacing, tokens['spacing-extra-tight'])
    assign('loading-wave-animation-duration', overrides.loadingWaveAnimationDuration, '834ms')
    assign('loading-wave-bar-height', overrides.loadingWaveBarHeight, '83.333333%')
    assign('loading-wave-bar-radius', overrides.loadingWaveBarRadius, tokens['radius-full'])
    assign('loading-wave-bar-width', overrides.loadingWaveBarWidth, '12.5%')
    assign('loading-wave-gap', overrides.loadingWaveGap, '6.25%')
  } else {
    assign('n-14', overrides.n14, '14px')
    assign('typography-body-size-main', overrides.typographyBodySizeMain, tokens['n-14'])
    assign('n-20', overrides.n20, '20px')
    assign('typography-body-line-height-size-main', overrides.typographyBodyLineHeightSizeMain, tokens['n-20'])
    assign('n-full', overrides.nFull, '9999px')
    assign('radius-full', overrides.radiusFull, tokens['n-full'])
    assign('n-28', overrides.n28, '28px')
    assign('n-6', overrides.n6, '6px')
    assign('blue-6', overrides.blue6, '#1C64FDFF')
    assign('primary-6', overrides.primary6, tokens['blue-6'])
    assign('blue-5', overrides.blue5, '#4480FFFF')
    assign('spacing-extra-tight', overrides.spacingExtraTight, tokens['n-6'])
    assign('n-2', overrides.n2, '2px')
    assign('loading-color-main', overrides.loadingColorMain, tokens['primary-6'])
    assign('loading-size', overrides.loadingSize, tokens['n-28'])
    assign('loading-spinner-animation-duration', overrides.loadingSpinnerAnimationDuration, '0.8s')
    assign('loading-spinner-dot-height', overrides.loadingSpinnerDotHeight, '25%')
    assign('loading-spinner-dot-radius', overrides.loadingSpinnerDotRadius, tokens['radius-full'])
    assign('loading-spinner-dot-width', overrides.loadingSpinnerDotWidth, '10%')
    assign('loading-spinner-dots-dot-radius', overrides.loadingSpinnerDotsDotRadius, tokens['radius-full'])
    assign('loading-spinner-dots-dot-size', overrides.loadingSpinnerDotsDotSize, '20%')
    assign('padding-ultra-tight', overrides.paddingUltraTight, tokens['n-2'])
    assign('loading-spinner-padding', overrides.loadingSpinnerPadding, tokens['padding-ultra-tight'])
    assign('loading-text-font-size', overrides.loadingTextFontSize, tokens['typography-body-size-main'])
    assign('loading-text-line-height', overrides.loadingTextLineHeight, tokens['typography-body-line-height-size-main'])
    assign('loading-text-spacing', overrides.loadingTextSpacing, tokens['spacing-extra-tight'])
    assign('loading-wave-animation-duration', overrides.loadingWaveAnimationDuration, '834ms')
    assign('loading-wave-bar-height', overrides.loadingWaveBarHeight, '83.333333%')
    assign('loading-wave-bar-radius', overrides.loadingWaveBarRadius, tokens['radius-full'])
    assign('loading-wave-bar-width', overrides.loadingWaveBarWidth, '12.5%')
    assign('loading-wave-gap', overrides.loadingWaveGap, '6.25%')
  }
  return tokens
}
