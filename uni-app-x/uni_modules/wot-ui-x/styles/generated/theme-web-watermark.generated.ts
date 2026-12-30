// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = ['watermark-opacity'] as const
export type WebWatermarkOwnToken = (typeof scopeTokenNames)[number]
export type WebWatermarkToken = WebBaseToken | WebWatermarkOwnToken
export type WebWatermarkTheme = Record<WebWatermarkToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebWatermarkTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebWatermarkTheme {
  const tokens = { ...base } as WebWatermarkTheme
  const assign = (key: WebWatermarkOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('watermark-opacity', overrides.watermarkOpacity, tokens['opacity-dimmer'])
  return tokens
}
