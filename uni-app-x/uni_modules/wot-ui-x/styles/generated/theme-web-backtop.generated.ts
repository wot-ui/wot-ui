// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'backtop-bg',
  'backtop-border-color',
  'backtop-color',
  'backtop-height',
  'backtop-icon-size',
  'backtop-radius',
  'backtop-radius-circle',
  'backtop-text-color',
  'backtop-text-font-size',
  'backtop-text-line-height',
  'backtop-width',
  'backtop-z-index'
] as const
export type WebBacktopOwnToken = (typeof scopeTokenNames)[number]
export type WebBacktopToken = WebBaseToken | WebBacktopOwnToken
export type WebBacktopTheme = Record<WebBacktopToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebBacktopTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebBacktopTheme {
  const tokens = { ...base } as WebBacktopTheme
  const assign = (key: WebBacktopOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('backtop-bg', overrides.backtopBg, tokens['filled-oppo'])
  assign('backtop-border-color', overrides.backtopBorderColor, tokens['border-main'])
  assign('backtop-color', overrides.backtopColor, tokens['icon-main'])
  assign('backtop-height', overrides.backtopHeight, tokens['n-48'])
  assign('backtop-icon-size', overrides.backtopIconSize, tokens['n-20'])
  assign('backtop-radius', overrides.backtopRadius, tokens['radius-main'])
  assign('backtop-radius-circle', overrides.backtopRadiusCircle, tokens['radius-full'])
  assign('backtop-text-color', overrides.backtopTextColor, tokens['text-main'])
  assign('backtop-text-font-size', overrides.backtopTextFontSize, tokens['typography-label-size-main'])
  assign('backtop-text-line-height', overrides.backtopTextLineHeight, tokens['typography-label-line-height-size-main'])
  assign('backtop-width', overrides.backtopWidth, tokens['n-48'])
  assign('backtop-z-index', overrides.backtopZIndex, '100')
  return tokens
}
