// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'signature-bg',
  'signature-border',
  'signature-button-margin-left',
  'signature-footer-margin-top',
  'signature-radius'
] as const
export type WebSignatureOwnToken = (typeof scopeTokenNames)[number]
export type WebSignatureToken = WebBaseToken | WebSignatureOwnToken
export type WebSignatureTheme = Record<WebSignatureToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSignatureTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSignatureTheme {
  const tokens = { ...base } as WebSignatureTheme
  const assign = (key: WebSignatureOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('signature-bg', overrides.signatureBg, tokens['filled-oppo'])
  assign('signature-border', overrides.signatureBorder, tokens['stroke-main'] + ' solid ' + tokens['border-main'])
  assign('signature-button-margin-left', overrides.signatureButtonMarginLeft, tokens['spacing-tight'])
  assign('signature-footer-margin-top', overrides.signatureFooterMarginTop, tokens['spacing-tight'])
  assign('signature-radius', overrides.signatureRadius, tokens['radius-main'])
  return tokens
}
