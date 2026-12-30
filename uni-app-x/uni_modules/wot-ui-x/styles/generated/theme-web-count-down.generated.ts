// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['count-down-font-size', 'count-down-line-height', 'count-down-text-color'] as const
export type WebCountDownOwnToken = (typeof scopeTokenNames)[number]
export type WebCountDownToken = WebBaseToken | WebCountDownOwnToken
export type WebCountDownTheme = Record<WebCountDownToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCountDownTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCountDownTheme {
  const tokens = { ...base } as WebCountDownTheme
  const assign = (key: WebCountDownOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('count-down-font-size', overrides.countDownFontSize, tokens['typography-body-size-main'])
  assign('count-down-line-height', overrides.countDownLineHeight, tokens['typography-body-line-height-size-main'])
  assign('count-down-text-color', overrides.countDownTextColor, tokens['text-main'])
  return tokens
}
