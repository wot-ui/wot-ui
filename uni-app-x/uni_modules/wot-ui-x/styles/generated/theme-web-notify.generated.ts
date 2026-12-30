// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'notify-danger-bg',
  'notify-danger-color',
  'notify-floating-bg',
  'notify-floating-color',
  'notify-floating-margin-horizontal',
  'notify-floating-margin-vertical',
  'notify-floating-radius',
  'notify-floating-shadow',
  'notify-font-size',
  'notify-icon-size',
  'notify-icon-spacing',
  'notify-line-height',
  'notify-padding',
  'notify-primary-bg',
  'notify-primary-color',
  'notify-success-bg',
  'notify-success-color',
  'notify-text-color',
  'notify-warning-bg',
  'notify-warning-color'
] as const
export type WebNotifyOwnToken = (typeof scopeTokenNames)[number]
export type WebNotifyToken = WebBaseToken | WebNotifyOwnToken
export type WebNotifyTheme = Record<WebNotifyToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebNotifyTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebNotifyTheme {
  const tokens = { ...base } as WebNotifyTheme
  const assign = (key: WebNotifyOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('notify-danger-bg', overrides.notifyDangerBg, tokens['danger-surface'])
  assign('notify-danger-color', overrides.notifyDangerColor, tokens['danger-main'])
  assign('notify-floating-bg', overrides.notifyFloatingBg, tokens['filled-oppo'])
  assign('notify-floating-color', overrides.notifyFloatingColor, tokens['text-main'])
  assign('notify-floating-margin-horizontal', overrides.notifyFloatingMarginHorizontal, tokens['spacing-loose'])
  assign('notify-floating-margin-vertical', overrides.notifyFloatingMarginVertical, tokens['spacing-loose'])
  assign('notify-floating-radius', overrides.notifyFloatingRadius, tokens['radius-large'])
  assign(
    'notify-floating-shadow',
    overrides.notifyFloatingShadow,
    '0 12px 48px 16px rgba(39, 43, 59, 0.03), 0 9px 28px 8px rgba(39, 43, 59, 0.05), 0 5px 12px 4px rgba(39, 43, 59, 0.06)'
  )
  assign('notify-font-size', overrides.notifyFontSize, tokens['typography-body-size-large'])
  assign('notify-icon-size', overrides.notifyIconSize, tokens['n-18'])
  assign('notify-icon-spacing', overrides.notifyIconSpacing, tokens['spacing-tight'])
  assign('notify-line-height', overrides.notifyLineHeight, tokens['typography-body-line-height-size-large'])
  assign('notify-padding', overrides.notifyPadding, tokens['padding-tight'] + ' ' + tokens['padding-loose'])
  assign('notify-primary-bg', overrides.notifyPrimaryBg, tokens['primary-1'])
  assign('notify-primary-color', overrides.notifyPrimaryColor, tokens['primary-6'])
  assign('notify-success-bg', overrides.notifySuccessBg, tokens['success-surface'])
  assign('notify-success-color', overrides.notifySuccessColor, tokens['success-main'])
  assign('notify-text-color', overrides.notifyTextColor, tokens['text-white'])
  assign('notify-warning-bg', overrides.notifyWarningBg, tokens['warning-surface'])
  assign('notify-warning-color', overrides.notifyWarningColor, tokens['warning-main'])
  return tokens
}
