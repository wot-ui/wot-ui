// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'video-preview-bg',
  'video-preview-close-color',
  'video-preview-close-margin',
  'video-preview-close-size',
  'video-preview-close-z-index',
  'video-preview-video-height',
  'video-preview-z-index'
] as const
export type WebVideoPreviewOwnToken = (typeof scopeTokenNames)[number]
export type WebVideoPreviewToken = WebBaseToken | WebVideoPreviewOwnToken
export type WebVideoPreviewTheme = Record<WebVideoPreviewToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebVideoPreviewTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebVideoPreviewTheme {
  const tokens = { ...base } as WebVideoPreviewTheme
  const assign = (key: WebVideoPreviewOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('video-preview-bg', overrides.videoPreviewBg, tokens['opac-9_75'])
  assign('video-preview-close-color', overrides.videoPreviewCloseColor, tokens['icon-white'])
  assign('video-preview-close-margin', overrides.videoPreviewCloseMargin, tokens['spacing-extra-loose'])
  assign('video-preview-close-size', overrides.videoPreviewCloseSize, tokens['n-24'])
  assign('video-preview-close-z-index', overrides.videoPreviewCloseZIndex, '10')
  assign('video-preview-video-height', overrides.videoPreviewVideoHeight, tokens['n-248'])
  assign('video-preview-z-index', overrides.videoPreviewZIndex, '1000')
  return tokens
}
