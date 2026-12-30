// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'calendar-bg',
  'calendar-confirm-border-color',
  'calendar-confirm-padding',
  'calendar-range-font-size',
  'calendar-range-item-color',
  'calendar-range-item-color-placeholder',
  'calendar-range-item-font-size',
  'calendar-range-item-font-weight',
  'calendar-range-item-line-color',
  'calendar-range-item-line-color-placeholder',
  'calendar-range-item-line-height',
  'calendar-range-item-padding',
  'calendar-range-padding',
  'calendar-range-separator-color',
  'calendar-range-separator-height',
  'calendar-range-separator-margin',
  'calendar-range-separator-width',
  'calendar-shortcuts-padding',
  'calendar-tabs-padding',
  'calendar-tabs-width',
  'calendar-tag-spacing-right'
] as const
export type WebCalendarOwnToken = (typeof scopeTokenNames)[number]
export type WebCalendarToken = WebBaseToken | WebCalendarOwnToken
export type WebCalendarTheme = Record<WebCalendarToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCalendarTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebCalendarTheme {
  const tokens = { ...base } as WebCalendarTheme
  const assign = (key: WebCalendarOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('calendar-bg', overrides.calendarBg, tokens['filled-oppo'])
  assign('calendar-confirm-border-color', overrides.calendarConfirmBorderColor, tokens['border-light'])
  assign('calendar-confirm-padding', overrides.calendarConfirmPadding, tokens['padding-tight'] + ' ' + tokens['padding-loose'])
  assign('calendar-range-font-size', overrides.calendarRangeFontSize, tokens['typography-body-size-main'])
  assign('calendar-range-item-color', overrides.calendarRangeItemColor, tokens['primary-6'])
  assign('calendar-range-item-color-placeholder', overrides.calendarRangeItemColorPlaceholder, tokens['text-placeholder'])
  assign('calendar-range-item-font-size', overrides.calendarRangeItemFontSize, tokens['typography-body-size-extra-large'])
  assign('calendar-range-item-font-weight', overrides.calendarRangeItemFontWeight, tokens['font-weight-medium'])
  assign('calendar-range-item-line-color', overrides.calendarRangeItemLineColor, tokens['primary-6'])
  assign('calendar-range-item-line-color-placeholder', overrides.calendarRangeItemLineColorPlaceholder, tokens['border-main'])
  assign('calendar-range-item-line-height', overrides.calendarRangeItemLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('calendar-range-item-padding', overrides.calendarRangeItemPadding, tokens['spacing-loose'] + ' ' + tokens['spacing-zero'])
  assign(
    'calendar-range-padding',
    overrides.calendarRangePadding,
    tokens['padding-zero'] + ' ' + tokens['padding-loose'] + ' ' + tokens['padding-extra-loose']
  )
  assign('calendar-range-separator-color', overrides.calendarRangeSeparatorColor, tokens['text-auxiliary'])
  assign('calendar-range-separator-height', overrides.calendarRangeSeparatorHeight, tokens['stroke-main'])
  assign('calendar-range-separator-margin', overrides.calendarRangeSeparatorMargin, tokens['spacing-zero'] + ' ' + tokens['spacing-tight'])
  assign('calendar-range-separator-width', overrides.calendarRangeSeparatorWidth, tokens['n-8'])
  assign('calendar-shortcuts-padding', overrides.calendarShortcutsPadding, tokens['padding-extra-tight'] + ' ' + tokens['padding-zero'])
  assign('calendar-tabs-padding', overrides.calendarTabsPadding, tokens['padding-zero'] + ' ' + tokens['padding-extra-loose'])
  assign('calendar-tabs-width', overrides.calendarTabsWidth, '100%')
  assign('calendar-tag-spacing-right', overrides.calendarTagSpacingRight, tokens['spacing-extra-loose'])
  return tokens
}
