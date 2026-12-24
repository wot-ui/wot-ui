// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
export const scopeTokenNames = [
  'circle-text-color',
  'circle-text-font-size',
  'circle-text-line-height',
  'coolgrey-1',
  'coolgrey-10',
  'n-20',
  'n-28',
  'text-main',
  'typography-title-line-height-size-large',
  'typography-title-size-large'
] as const
export type WebCircleToken = (typeof scopeTokenNames)[number]
export type WebCircleTheme = Record<WebCircleToken, string>
const componentNames = new Set<string>(['circle-text-color', 'circle-text-font-size', 'circle-text-line-height'])
const componentAliases: Record<string, string> = {}
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? componentAliases[name] ?? '--wot-' + name : undefined
}
export function resolveWebCircleTheme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): WebCircleTheme {
  const tokens = {} as WebCircleTheme
  const assign = (key: WebCircleToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  if (mode === 'dark') {
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
    assign('text-main', overrides.textMain, tokens['coolgrey-1'])
    assign('n-20', overrides.n20, '20px')
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
    assign('typography-title-size-large', overrides.typographyTitleSizeLarge, tokens['n-20'])
    assign('n-28', overrides.n28, '28px')
    assign('typography-title-line-height-size-large', overrides.typographyTitleLineHeightSizeLarge, tokens['n-28'])
    assign('circle-text-color', overrides.circleTextColor, 'currentColor')
    assign('circle-text-font-size', overrides.circleTextFontSize, tokens['typography-title-size-large'])
    assign('circle-text-line-height', overrides.circleTextLineHeight, tokens['typography-title-line-height-size-large'])
  } else {
    assign('coolgrey-10', overrides.coolgrey10, '#1D1F29FF')
    assign('text-main', overrides.textMain, tokens['coolgrey-10'])
    assign('n-20', overrides.n20, '20px')
    assign('coolgrey-1', overrides.coolgrey1, '#F7F8FAFF')
    assign('typography-title-size-large', overrides.typographyTitleSizeLarge, tokens['n-20'])
    assign('n-28', overrides.n28, '28px')
    assign('typography-title-line-height-size-large', overrides.typographyTitleLineHeightSizeLarge, tokens['n-28'])
    assign('circle-text-color', overrides.circleTextColor, 'currentColor')
    assign('circle-text-font-size', overrides.circleTextFontSize, tokens['typography-title-size-large'])
    assign('circle-text-line-height', overrides.circleTextLineHeight, tokens['typography-title-line-height-size-large'])
  }
  return tokens
}
