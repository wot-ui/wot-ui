// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'image-preview-bg',
  'image-preview-close-color',
  'image-preview-close-margin',
  'image-preview-close-size',
  'image-preview-index-color',
  'image-preview-index-font-size',
  'image-preview-index-font-weight',
  'image-preview-index-line-height',
  'image-preview-index-margin'
] as const
export type WebImagePreviewOwnToken = (typeof scopeTokenNames)[number]
export type WebImagePreviewToken = WebBaseToken | WebImagePreviewOwnToken
export type WebImagePreviewTheme = Record<WebImagePreviewToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebImagePreviewTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebImagePreviewTheme {
  const tokens = { ...base } as WebImagePreviewTheme
  const assign = (key: WebImagePreviewOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('image-preview-bg', overrides.imagePreviewBg, tokens['opac-9_75'])
  assign('image-preview-close-color', overrides.imagePreviewCloseColor, tokens['icon-white'])
  assign('image-preview-close-margin', overrides.imagePreviewCloseMargin, tokens['spacing-extra-loose'])
  assign('image-preview-close-size', overrides.imagePreviewCloseSize, tokens['n-24'])
  assign('image-preview-index-color', overrides.imagePreviewIndexColor, tokens['text-white'])
  assign('image-preview-index-font-size', overrides.imagePreviewIndexFontSize, tokens['typography-title-size-main'])
  assign('image-preview-index-font-weight', overrides.imagePreviewIndexFontWeight, tokens['typography-title-font-weight-main'])
  assign('image-preview-index-line-height', overrides.imagePreviewIndexLineHeight, tokens['typography-title-line-height-size-main'])
  assign('image-preview-index-margin', overrides.imagePreviewIndexMargin, tokens['spacing-extra-loose'])
  return tokens
}
