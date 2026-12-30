// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'tour-buttons-margin-top',
  'tour-highlight-animation-timing',
  'tour-highlight-shadow-color',
  'tour-info-color',
  'tour-info-font-size',
  'tour-info-line-height',
  'tour-popover-bg',
  'tour-popover-max-width',
  'tour-popover-min-width',
  'tour-popover-padding',
  'tour-popover-radius',
  'tour-popover-z-index',
  'tour-z-index'
] as const
export type WebTourOwnToken = (typeof scopeTokenNames)[number]
export type WebTourToken = WebBaseToken | WebTourOwnToken
export type WebTourTheme = Record<WebTourToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTourTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTourTheme {
  const tokens = { ...base } as WebTourTheme
  const assign = (key: WebTourOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('tour-buttons-margin-top', overrides.tourButtonsMarginTop, tokens['spacing-tight'])
  assign('tour-highlight-animation-timing', overrides.tourHighlightAnimationTiming, 'ease-in-out')
  assign('tour-highlight-shadow-color', overrides.tourHighlightShadowColor, tokens['opac-7_55'])
  assign('tour-info-color', overrides.tourInfoColor, tokens['text-main'])
  assign('tour-info-font-size', overrides.tourInfoFontSize, tokens['typography-body-size-main'])
  assign('tour-info-line-height', overrides.tourInfoLineHeight, tokens['typography-body-line-height-size-main'])
  assign('tour-popover-bg', overrides.tourPopoverBg, tokens['filled-oppo'])
  assign('tour-popover-max-width', overrides.tourPopoverMaxWidth, 'calc(' + tokens['n-1'] + ' * 340)')
  assign('tour-popover-min-width', overrides.tourPopoverMinWidth, 'calc(' + tokens['n-1'] + ' * 200)')
  assign('tour-popover-padding', overrides.tourPopoverPadding, tokens['padding-loose'])
  assign('tour-popover-radius', overrides.tourPopoverRadius, tokens['radius-main'])
  assign('tour-popover-z-index', overrides.tourPopoverZIndex, '1000')
  assign('tour-z-index', overrides.tourZIndex, '999')
  return tokens
}
