// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'rich-text-color',
  'rich-text-font-size',
  'rich-text-image-state-bg',
  'rich-text-image-state-color',
  'rich-text-image-state-min-height',
  'rich-text-line-height',
  'rich-text-video-height'
] as const
export type WebRichTextOwnToken = (typeof scopeTokenNames)[number]
export type WebRichTextToken = WebBaseToken | WebRichTextOwnToken
export type WebRichTextTheme = Record<WebRichTextToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebRichTextTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebRichTextTheme {
  const tokens = { ...base } as WebRichTextTheme
  const assign = (key: WebRichTextOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('rich-text-color', overrides.richTextColor, tokens['text-main'])
  assign('rich-text-font-size', overrides.richTextFontSize, tokens['typography-body-size-main'])
  assign('rich-text-image-state-bg', overrides.richTextImageStateBg, tokens['filled-content'])
  assign('rich-text-image-state-color', overrides.richTextImageStateColor, tokens['text-secondary'])
  assign('rich-text-image-state-min-height', overrides.richTextImageStateMinHeight, tokens['n-48'])
  assign('rich-text-line-height', overrides.richTextLineHeight, '1.7')
  assign('rich-text-video-height', overrides.richTextVideoHeight, '225px')
  return tokens
}
