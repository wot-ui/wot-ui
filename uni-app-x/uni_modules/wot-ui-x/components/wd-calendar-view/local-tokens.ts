import { resolveTheme, type ResolvedTheme, type ThemeToken } from '../../styles/theme'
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

const defaultTheme = resolveTheme()

function normalizeLength(theme: ResolvedTheme, key: ThemeToken): string {
  const fallback = parsePx(defaultTheme[key], 0)
  return `${Math.max(0, parsePx(theme[key], fallback))}px`
}

function normalizeSpacing(theme: ResolvedTheme, key: ThemeToken): string {
  const fallback = parseSpacing(defaultTheme[key])
  return parseSpacing(theme[key], fallback)
    .map((value) => `${key === 'calendar-view-panel-title-margin' ? value : Math.max(0, value)}px`)
    .join(' ')
}

/** 为面板渲染和滚动定位共用解析后的尺寸。 */
export function resolveCalendarViewTokens(theme: ResolvedTheme): CalendarViewTokens {
  return {
    panelTitleLineHeight: normalizeLength(theme, 'calendar-view-panel-title-line-height'),
    panelTitlePadding: normalizeSpacing(theme, 'calendar-view-panel-title-padding'),
    panelTitleMargin: normalizeSpacing(theme, 'calendar-view-panel-title-margin'),
    dayFontSize: theme['calendar-view-day-font-size'],
    dayFontWeight: theme['calendar-view-day-font-weight'],
    dayHeight: normalizeLength(theme, 'calendar-view-day-height'),
    monthHeight: normalizeLength(theme, 'calendar-view-month-height'),
    infoFontSize: theme['calendar-view-info-font-size'],
    infoLineHeight: theme['calendar-view-info-line-height'],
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
