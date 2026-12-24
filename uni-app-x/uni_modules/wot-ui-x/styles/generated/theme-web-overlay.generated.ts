// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
export const scopeTokenNames = ['opac-7_55', 'overlay-bg'] as const
export type WebOverlayToken = (typeof scopeTokenNames)[number]
export type WebOverlayTheme = Record<WebOverlayToken, string>
const componentNames = new Set<string>(['overlay-bg'])
const componentAliases: Record<string, string> = {}
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? componentAliases[name] ?? '--wot-' + name : undefined
}
export function resolveWebOverlayTheme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): WebOverlayTheme {
  const tokens = {} as WebOverlayTheme
  const assign = (key: WebOverlayToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  if (mode === 'dark') {
    assign('opac-7_55', overrides.opac7_55, '#0000008C')
    assign('overlay-bg', overrides.overlayBg, tokens['opac-7_55'])
  } else {
    assign('opac-7_55', overrides.opac7_55, '#0000008C')
    assign('overlay-bg', overrides.overlayBg, tokens['opac-7_55'])
  }
  return tokens
}
