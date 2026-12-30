// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'calendar-view-border-radius-active',
  'calendar-view-color-active',
  'calendar-view-color-disabled',
  'calendar-view-color-selected',
  'calendar-view-control-color-disabled',
  'calendar-view-control-icon-color',
  'calendar-view-control-icon-size',
  'calendar-view-control-icon-spacing',
  'calendar-view-controls-padding',
  'calendar-view-day-color',
  'calendar-view-day-font-size',
  'calendar-view-day-font-weight',
  'calendar-view-day-height',
  'calendar-view-info-font-size',
  'calendar-view-info-line-height',
  'calendar-view-info-position',
  'calendar-view-item-margin-bottom',
  'calendar-view-item-padding',
  'calendar-view-month-font-weight',
  'calendar-view-month-height',
  'calendar-view-month-width',
  'calendar-view-panel-title-color',
  'calendar-view-panel-title-font-size',
  'calendar-view-panel-title-font-weight',
  'calendar-view-panel-title-line-height',
  'calendar-view-panel-title-margin',
  'calendar-view-panel-title-padding',
  'calendar-view-range-bg',
  'calendar-view-range-color',
  'calendar-view-time-box-shadow',
  'calendar-view-time-picker-color',
  'calendar-view-time-picker-font-size',
  'calendar-view-week-color',
  'calendar-view-week-font-size',
  'calendar-view-week-line-height',
  'calendar-view-weeks-padding'
] as const
export type WebCalendarViewOwnToken = (typeof scopeTokenNames)[number]
export type WebCalendarViewToken = WebBaseToken | WebCalendarViewOwnToken
export type WebCalendarViewTheme = Record<WebCalendarViewToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebCalendarViewTheme(
  mode: 'light' | 'dark',
  base: WebBaseTheme,
  overrides: ConfigProviderThemeVars = {}
): WebCalendarViewTheme {
  const tokens = { ...base } as WebCalendarViewTheme
  const assign = (key: WebCalendarViewOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('calendar-view-border-radius-active', overrides.calendarViewBorderRadiusActive, tokens['radius-main'])
  assign('calendar-view-color-active', overrides.calendarViewColorActive, tokens['primary-6'])
  assign('calendar-view-color-disabled', overrides.calendarViewColorDisabled, tokens['text-disabled'])
  assign('calendar-view-color-selected', overrides.calendarViewColorSelected, tokens['text-white'])
  assign('calendar-view-control-color-disabled', overrides.calendarViewControlColorDisabled, tokens['icon-disabled'])
  assign('calendar-view-control-icon-color', overrides.calendarViewControlIconColor, tokens['icon-secondary'])
  assign('calendar-view-control-icon-size', overrides.calendarViewControlIconSize, tokens['n-20'])
  assign('calendar-view-control-icon-spacing', overrides.calendarViewControlIconSpacing, tokens['spacing-extra-loose'])
  assign('calendar-view-controls-padding', overrides.calendarViewControlsPadding, tokens['padding-loose'])
  assign('calendar-view-day-color', overrides.calendarViewDayColor, tokens['text-main'])
  assign('calendar-view-day-font-size', overrides.calendarViewDayFontSize, tokens['typography-body-size-extra-large'])
  assign('calendar-view-day-font-weight', overrides.calendarViewDayFontWeight, tokens['font-weight-medium'])
  assign('calendar-view-day-height', overrides.calendarViewDayHeight, tokens['n-60'])
  assign('calendar-view-info-font-size', overrides.calendarViewInfoFontSize, tokens['typography-label-size-extra-small'])
  assign('calendar-view-info-line-height', overrides.calendarViewInfoLineHeight, tokens['typography-label-line-height-size-extra-small'])
  assign('calendar-view-info-position', overrides.calendarViewInfoPosition, tokens['spacing-extra-tight'])
  assign('calendar-view-item-margin-bottom', overrides.calendarViewItemMarginBottom, tokens['spacing-super-tight'])
  assign('calendar-view-item-padding', overrides.calendarViewItemPadding, tokens['padding-zero'] + ' ' + tokens['spacing-loose'])
  assign('calendar-view-month-font-weight', overrides.calendarViewMonthFontWeight, tokens['font-weight-medium'])
  assign('calendar-view-month-height', overrides.calendarViewMonthHeight, tokens['n-60'])
  assign('calendar-view-month-width', overrides.calendarViewMonthWidth, tokens['n-60'])
  assign('calendar-view-panel-title-color', overrides.calendarViewPanelTitleColor, tokens['text-main'])
  assign('calendar-view-panel-title-font-size', overrides.calendarViewPanelTitleFontSize, tokens['typography-body-size-main'])
  assign('calendar-view-panel-title-font-weight', overrides.calendarViewPanelTitleFontWeight, tokens['font-weight-medium'])
  assign('calendar-view-panel-title-line-height', overrides.calendarViewPanelTitleLineHeight, tokens['typography-body-line-height-size-main'])
  assign('calendar-view-panel-title-margin', overrides.calendarViewPanelTitleMargin, tokens['spacing-super-tight'] + ' ' + tokens['spacing-zero'])
  assign('calendar-view-panel-title-padding', overrides.calendarViewPanelTitlePadding, tokens['padding-extra-tight'] + ' ' + tokens['padding-loose'])
  assign('calendar-view-range-bg', overrides.calendarViewRangeBg, tokens['primary-2'])
  assign('calendar-view-range-color', overrides.calendarViewRangeColor, tokens['text-main'])
  assign(
    'calendar-view-time-box-shadow',
    overrides.calendarViewTimeBoxShadow,
    tokens['n-0'] + ' calc(0px - ' + tokens['n-4'] + ') ' + tokens['n-8'] + ' ' + tokens['n-0'] + ' ' + tokens['opac-1_02']
  )
  assign('calendar-view-time-picker-color', overrides.calendarViewTimePickerColor, tokens['text-main'])
  assign('calendar-view-time-picker-font-size', overrides.calendarViewTimePickerFontSize, tokens['typography-body-size-extra-large'])
  assign('calendar-view-week-color', overrides.calendarViewWeekColor, tokens['text-secondary'])
  assign('calendar-view-week-font-size', overrides.calendarViewWeekFontSize, tokens['typography-body-size-main'])
  assign('calendar-view-week-line-height', overrides.calendarViewWeekLineHeight, tokens['typography-body-line-height-size-main'])
  assign('calendar-view-weeks-padding', overrides.calendarViewWeeksPadding, tokens['padding-tight'] + ' ' + tokens['spacing-loose'])
  return tokens
}
