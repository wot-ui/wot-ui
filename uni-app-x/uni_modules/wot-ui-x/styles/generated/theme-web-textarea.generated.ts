// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'textarea-bg',
  'textarea-count-color',
  'textarea-count-font-size',
  'textarea-count-line-height',
  'textarea-disabled-color',
  'textarea-error-color',
  'textarea-icon-color',
  'textarea-icon-font-size',
  'textarea-icon-margin',
  'textarea-inner-color',
  'textarea-inner-font-size',
  'textarea-inner-line-height',
  'textarea-inner-min-height',
  'textarea-inner-placeholder-color',
  'textarea-padding'
] as const
export type WebTextareaOwnToken = (typeof scopeTokenNames)[number]
export type WebTextareaToken = WebBaseToken | WebTextareaOwnToken
export type WebTextareaTheme = Record<WebTextareaToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTextareaTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTextareaTheme {
  const tokens = { ...base } as WebTextareaTheme
  const assign = (key: WebTextareaOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('textarea-bg', overrides.textareaBg, tokens['filled-oppo'])
  assign('textarea-count-color', overrides.textareaCountColor, tokens['text-auxiliary'])
  assign('textarea-count-font-size', overrides.textareaCountFontSize, tokens['typography-body-size-main'])
  assign('textarea-count-line-height', overrides.textareaCountLineHeight, tokens['typography-body-line-height-size-main'])
  assign('textarea-disabled-color', overrides.textareaDisabledColor, tokens['text-disabled'])
  assign('textarea-error-color', overrides.textareaErrorColor, tokens['danger-main'])
  assign('textarea-icon-color', overrides.textareaIconColor, tokens['icon-secondary'])
  assign('textarea-icon-font-size', overrides.textareaIconFontSize, tokens['n-18'])
  assign('textarea-icon-margin', overrides.textareaIconMargin, tokens['spacing-tight'])
  assign('textarea-inner-color', overrides.textareaInnerColor, tokens['text-main'])
  assign('textarea-inner-font-size', overrides.textareaInnerFontSize, tokens['typography-body-size-main'])
  assign('textarea-inner-line-height', overrides.textareaInnerLineHeight, tokens['typography-body-line-height-size-main'])
  assign('textarea-inner-min-height', overrides.textareaInnerMinHeight, tokens['n-20'])
  assign('textarea-inner-placeholder-color', overrides.textareaInnerPlaceholderColor, tokens['text-placeholder'])
  assign('textarea-padding', overrides.textareaPadding, tokens['padding-loose'] + ' ' + tokens['padding-loose'])
  return tokens
}
