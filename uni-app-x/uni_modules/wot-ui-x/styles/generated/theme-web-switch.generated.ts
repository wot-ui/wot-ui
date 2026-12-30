// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'switch-color-action-bg',
  'switch-color-action-icon',
  'switch-color-active-bg',
  'switch-color-active-icon',
  'switch-color-inactive-bg',
  'switch-color-inactive-icon',
  'switch-color-inner-active-text',
  'switch-color-inner-inactive-text',
  'switch-disabled',
  'switch-inner-font-size',
  'switch-left-right-padding',
  'switch-radius',
  'switch-radius-action',
  'switch-radius-action-full',
  'switch-radius-full',
  'switch-size',
  'switch-size-action-height',
  'switch-size-action-icon',
  'switch-size-action-width',
  'switch-size-icon',
  'switch-size-inner-height',
  'switch-size-inner-min-width',
  'switch-spacing',
  'switch-top-bottom-padding',
  'switch-transition-duration'
] as const
export type WebSwitchOwnToken = (typeof scopeTokenNames)[number]
export type WebSwitchToken = WebBaseToken | WebSwitchOwnToken
export type WebSwitchTheme = Record<WebSwitchToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSwitchTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSwitchTheme {
  const tokens = { ...base } as WebSwitchTheme
  const assign = (key: WebSwitchOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('switch-color-action-bg', overrides.switchColorActionBg, tokens['base-white'])
  assign('switch-color-action-icon', overrides.switchColorActionIcon, tokens['primary-6'])
  assign('switch-color-active-bg', overrides.switchColorActiveBg, tokens['primary-6'])
  assign('switch-color-active-icon', overrides.switchColorActiveIcon, tokens['icon-white'])
  assign('switch-color-inactive-bg', overrides.switchColorInactiveBg, tokens['filled-strong'])
  assign('switch-color-inactive-icon', overrides.switchColorInactiveIcon, tokens['icon-auxiliary'])
  assign('switch-color-inner-active-text', overrides.switchColorInnerActiveText, tokens['text-white'])
  assign('switch-color-inner-inactive-text', overrides.switchColorInnerInactiveText, tokens['text-auxiliary'])
  assign('switch-disabled', overrides.switchDisabled, tokens['opacity-disabled'])
  assign('switch-inner-font-size', overrides.switchInnerFontSize, tokens['typography-body-size-main'])
  assign('switch-left-right-padding', overrides.switchLeftRightPadding, tokens['padding-tight'])
  assign('switch-radius', overrides.switchRadius, tokens['radius-main'])
  assign('switch-radius-action', overrides.switchRadiusAction, tokens['radius-small'])
  assign('switch-radius-action-full', overrides.switchRadiusActionFull, tokens['radius-full'])
  assign('switch-radius-full', overrides.switchRadiusFull, tokens['radius-full'])
  assign('switch-size', overrides.switchSize, tokens['n-26'])
  assign('switch-size-action-height', overrides.switchSizeActionHeight, '1em')
  assign('switch-size-action-icon', overrides.switchSizeActionIcon, '0.5em')
  assign('switch-size-action-width', overrides.switchSizeActionWidth, '1em')
  assign('switch-size-icon', overrides.switchSizeIcon, '0.5em')
  assign('switch-top-bottom-padding', overrides.switchTopBottomPadding, tokens['padding-ultra-tight'])
  assign(
    'switch-size-inner-height',
    overrides.switchSizeInnerHeight,
    'calc(' + tokens['switch-size-action-height'] + ' + ' + tokens['switch-top-bottom-padding'] + ' * 2)'
  )
  assign('switch-size-inner-min-width', overrides.switchSizeInnerMinWidth, 'calc(1.8em + ' + tokens['switch-top-bottom-padding'] + ' * 2)')
  assign('switch-spacing', overrides.switchSpacing, tokens['spacing-super-tight'])
  assign('switch-transition-duration', overrides.switchTransitionDuration, '0.3s')
  return tokens
}
