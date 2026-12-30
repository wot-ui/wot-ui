// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'skeleton-animation-flashed',
  'skeleton-animation-flashed-opacity',
  'skeleton-animation-gradient',
  'skeleton-circle-border-radius',
  'skeleton-circle-height',
  'skeleton-col-bg',
  'skeleton-rect-border-radius',
  'skeleton-rect-height',
  'skeleton-row-margin-bottom',
  'skeleton-text-border-radius',
  'skeleton-text-height'
] as const
export type WebSkeletonOwnToken = (typeof scopeTokenNames)[number]
export type WebSkeletonToken = WebBaseToken | WebSkeletonOwnToken
export type WebSkeletonTheme = Record<WebSkeletonToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSkeletonTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSkeletonTheme {
  const tokens = { ...base } as WebSkeletonTheme
  const assign = (key: WebSkeletonOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('skeleton-animation-flashed', overrides.skeletonAnimationFlashed, tokens['filled-bottom'])
  assign('skeleton-animation-flashed-opacity', overrides.skeletonAnimationFlashedOpacity, tokens['opacity-backdrop'])
  assign('skeleton-animation-gradient', overrides.skeletonAnimationGradient, tokens['filled-bottom'])
  assign('skeleton-circle-border-radius', overrides.skeletonCircleBorderRadius, tokens['radius-full'])
  assign('skeleton-circle-height', overrides.skeletonCircleHeight, tokens['n-48'])
  assign('skeleton-col-bg', overrides.skeletonColBg, tokens['filled-strong'])
  assign('skeleton-rect-border-radius', overrides.skeletonRectBorderRadius, tokens['radius-main'])
  assign('skeleton-rect-height', overrides.skeletonRectHeight, tokens['n-16'])
  assign('skeleton-row-margin-bottom', overrides.skeletonRowMarginBottom, tokens['spacing-loose'])
  assign('skeleton-text-border-radius', overrides.skeletonTextBorderRadius, tokens['radius-small'])
  assign('skeleton-text-height', overrides.skeletonTextHeight, tokens['n-16'])
  return tokens
}
