// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { resolveWebBaseTheme } from '../../styles/generated/theme-web-base.generated'
import { resolveWebCalendarViewTheme } from '../../styles/generated/theme-web-calendar-view.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { resolveTheme } from '../../styles/theme'
// #endif
import type { ThemeToken } from '../../styles/theme'
import type { ThemeTokenValues } from '../../styles/theme-value'
import { readThemeToken } from '../../styles/theme-value'
import { parsePx, parseSpacing, verticalSpacing } from './layout'

export interface CalendarViewTokens {
  panelTitleLineHeight: string
  panelTitlePadding: string
  panelTitleMargin: string
  dayFontSize: string
  dayFontWeight: string
  dayHeight: string
  monthHeight: string
  infoFontSize: string
  infoLineHeight: string
  itemMarginBottom: string
  itemPadding: string
}

let defaultTheme: ThemeTokenValues
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
defaultTheme = resolveWebCalendarViewTheme('light', resolveWebBaseTheme('light'))
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
defaultTheme = resolveTheme()
// #endif

function normalizeLength(theme: ThemeTokenValues, key: ThemeToken): string {
  const fallback = parsePx(readThemeToken(defaultTheme, key), 0)
  return `${Math.max(0, parsePx(readThemeToken(theme, key), fallback))}px`
}

function normalizeSpacing(theme: ThemeTokenValues, key: ThemeToken): string {
  const fallback = parseSpacing(readThemeToken(defaultTheme, key))
  return parseSpacing(readThemeToken(theme, key), fallback)
    .map((value) => `${key === 'calendar-view-panel-title-margin' ? value : Math.max(0, value)}px`)
    .join(' ')
}

/** 为面板渲染和滚动定位共用解析后的尺寸。 */
export function resolveCalendarViewTokens(theme: ThemeTokenValues): CalendarViewTokens {
  return {
    panelTitleLineHeight: normalizeLength(theme, 'calendar-view-panel-title-line-height'),
    panelTitlePadding: normalizeSpacing(theme, 'calendar-view-panel-title-padding'),
    panelTitleMargin: normalizeSpacing(theme, 'calendar-view-panel-title-margin'),
    dayFontSize: readThemeToken(theme, 'calendar-view-day-font-size'),
    dayFontWeight: readThemeToken(theme, 'calendar-view-day-font-weight'),
    dayHeight: normalizeLength(theme, 'calendar-view-day-height'),
    monthHeight: normalizeLength(theme, 'calendar-view-month-height'),
    infoFontSize: readThemeToken(theme, 'calendar-view-info-font-size'),
    infoLineHeight: readThemeToken(theme, 'calendar-view-info-line-height'),
    itemMarginBottom: normalizeLength(theme, 'calendar-view-item-margin-bottom'),
    itemPadding: normalizeSpacing(theme, 'calendar-view-item-padding')
  }
}

/** 行高/行间距/标题块高度，供渲染与滚动定位共用。 */
export interface CalendarPanelMetrics {
  dayHeight: number
  monthHeight: number
  bodyPadding: number
  bodyPaddingTop: number
  rowGap: number
  titleHeight: number
}

/** 由令牌换算月份/年份面板的度量。 */
export function resolvePanelMetrics(tokens: CalendarViewTokens): CalendarPanelMetrics {
  return {
    dayHeight: parsePx(tokens.dayHeight, 60),
    monthHeight: parsePx(tokens.monthHeight, 60),
    bodyPadding: verticalSpacing(tokens.itemPadding),
    bodyPaddingTop: parseSpacing(tokens.itemPadding)[0],
    rowGap: parsePx(tokens.itemMarginBottom, 4),
    titleHeight: parsePx(tokens.panelTitleLineHeight, 20) + verticalSpacing(tokens.panelTitlePadding) + verticalSpacing(tokens.panelTitleMargin)
  }
}
