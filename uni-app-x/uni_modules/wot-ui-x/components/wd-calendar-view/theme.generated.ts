// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const calendarViewTheme = decodeThemeRoles(
  'calendar-view-',
  '.wd-calendar-view--',
  [
    'calendar-view.controls',
    'calendar-view.day-info',
    'calendar-view.month-text',
    'calendar-view.title',
    'calendar-view.time-box',
    'calendar-view.time-picker',
    'calendar-view.week-text'
  ],
  [
    'padding-bottom',
    'padding-left',
    'padding-right',
    'padding-top',
    'bottom',
    'top',
    'font-weight',
    'color',
    'font-size',
    'box-shadow',
    'line-height'
  ],
  {
    'controls-padding-bottom': [0, 0, 'calendar-view-controls-padding', '.wd-calendar-view__controls'],
    'controls-padding-left': [0, 1, 'calendar-view-controls-padding', '.wd-calendar-view__controls'],
    'controls-padding-right': [0, 2, 'calendar-view-controls-padding', '.wd-calendar-view__controls'],
    'controls-padding-top': [0, 3, 'calendar-view-controls-padding', '.wd-calendar-view__controls'],
    'info-day-bottom': [1, 4, 'calendar-view-info-position', '.wd-calendar-view__info--bottom'],
    'info-day-top': [1, 5, 'calendar-view-info-position', '.wd-calendar-view__info--top'],
    'info-year-bottom': [1, 4, 'calendar-view-info-position', '.wd-calendar-view__year-info--bottom'],
    'info-year-top': [1, 5, 'calendar-view-info-position', '.wd-calendar-view__year-info--top'],
    'month-font-weight': [2, 6, '', '.wd-calendar-view__month-text'],
    'month-title-color': [3, 7, 'calendar-view-panel-title-color', '.wd-calendar-view__month-title'],
    'month-title-font-size': [3, 8, 'calendar-view-panel-title-font-size', '.wd-calendar-view__month-title'],
    'month-title-font-weight': [3, 6, 'calendar-view-panel-title-font-weight', '.wd-calendar-view__month-title'],
    'panel-title-color': [3, 7, '', '.wd-calendar-view__panel-title'],
    'panel-title-font-size': [3, 8, '', '.wd-calendar-view__panel-title'],
    'panel-title-font-weight': [3, 6, '', '.wd-calendar-view__panel-title'],
    'time-box-shadow': [4, 9, '', '.wd-calendar-view__time'],
    'time-picker-color': [5, 7, '', '.wd-calendar-view__time-picker'],
    'time-picker-font-size': [5, 8, '', '.wd-calendar-view__time-picker'],
    'week-color': [6, 7, '', '.wd-calendar-view__week-text'],
    'week-font-size': [6, 8, '', '.wd-calendar-view__week-text'],
    'week-line-height': [6, 10, '', '.wd-calendar-view__week-text'],
    'year-panel-controls-padding-bottom': [0, 0, 'calendar-view-controls-padding', '.wd-calendar-view__year-panel-controls'],
    'year-panel-controls-padding-left': [0, 1, 'calendar-view-controls-padding', '.wd-calendar-view__year-panel-controls'],
    'year-panel-controls-padding-right': [0, 2, 'calendar-view-controls-padding', '.wd-calendar-view__year-panel-controls'],
    'year-panel-controls-padding-top': [0, 3, 'calendar-view-controls-padding', '.wd-calendar-view__year-panel-controls'],
    'year-panel-title-color': [3, 7, 'calendar-view-panel-title-color', '.wd-calendar-view__year-panel-title'],
    'year-panel-title-font-size': [3, 8, 'calendar-view-panel-title-font-size', '.wd-calendar-view__year-panel-title'],
    'year-panel-title-font-weight': [3, 6, 'calendar-view-panel-title-font-weight', '.wd-calendar-view__year-panel-title'],
    'year-title-color': [3, 7, 'calendar-view-panel-title-color', '.wd-calendar-view__year-title'],
    'year-title-font-size': [3, 8, 'calendar-view-panel-title-font-size', '.wd-calendar-view__year-title'],
    'year-title-font-weight': [3, 6, 'calendar-view-panel-title-font-weight', '.wd-calendar-view__year-title']
  }
)
