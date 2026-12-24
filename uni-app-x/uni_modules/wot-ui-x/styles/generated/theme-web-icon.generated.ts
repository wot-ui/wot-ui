// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
export const scopeTokenNames = ['coolgrey-1', 'coolgrey-10', 'icon-font-size', 'icon-main', 'n-14', 'typography-body-size-main'] as const
export type WebIconToken = (typeof scopeTokenNames)[number]
export type WebIconTheme = Record<WebIconToken, string>
const componentNames = new Set<string>(['icon-font-size'])
const componentAliases: Record<string, string> = {}
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? componentAliases[name] ?? '--wot-' + name : undefined
}
export function resolveWebIconTheme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): WebIconTheme {
  const tokens = {} as WebIconTheme
  const assign = (key: WebIconToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  if (mode === 'dark') {
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
    assign('n-14', overrides.n14, '14px')
    assign('typography-body-size-main', overrides.typographyBodySizeMain, tokens['n-14'])
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
    assign('icon-main', overrides.iconMain, tokens['coolgrey-1'])
    assign('icon-font-size', overrides.iconFontSize, tokens['typography-body-size-main'])
  } else {
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
    assign('n-14', overrides.n14, '14px')
    assign('typography-body-size-main', overrides.typographyBodySizeMain, tokens['n-14'])
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
    assign('icon-main', overrides.iconMain, tokens['coolgrey-10'])
    assign('icon-font-size', overrides.iconFontSize, tokens['typography-body-size-main'])
  }
  return tokens
}
