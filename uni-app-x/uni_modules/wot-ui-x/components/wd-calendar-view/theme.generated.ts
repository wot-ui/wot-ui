// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const calendarViewTheme = {
  'controls-padding-bottom': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-bottom',
    selector: '.wd-calendar-view__controls'
  },
  'controls-padding-left': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-left',
    selector: '.wd-calendar-view__controls'
  },
  'controls-padding-right': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-right',
    selector: '.wd-calendar-view__controls'
  },
  'controls-padding-top': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-top',
    selector: '.wd-calendar-view__controls'
  },
  'info-day-bottom': {
    token: 'calendar-view-info-position',
    consumer: 'calendar-view.day-info',
    property: 'bottom',
    selector: '.wd-calendar-view__info--bottom'
  },
  'info-day-top': {
    token: 'calendar-view-info-position',
    consumer: 'calendar-view.day-info',
    property: 'top',
    selector: '.wd-calendar-view__info--top'
  },
  'info-year-bottom': {
    token: 'calendar-view-info-position',
    consumer: 'calendar-view.day-info',
    property: 'bottom',
    selector: '.wd-calendar-view__year-info--bottom'
  },
  'info-year-top': {
    token: 'calendar-view-info-position',
    consumer: 'calendar-view.day-info',
    property: 'top',
    selector: '.wd-calendar-view__year-info--top'
  },
  'month-font-weight': {
    token: 'calendar-view-month-font-weight',
    consumer: 'calendar-view.month-text',
    property: 'font-weight',
    selector: '.wd-calendar-view__month-text'
  },
  'month-title-color': {
    token: 'calendar-view-panel-title-color',
    consumer: 'calendar-view.title',
    property: 'color',
    selector: '.wd-calendar-view__month-title'
  },
  'month-title-font-size': {
    token: 'calendar-view-panel-title-font-size',
    consumer: 'calendar-view.title',
    property: 'font-size',
    selector: '.wd-calendar-view__month-title'
  },
  'month-title-font-weight': {
    token: 'calendar-view-panel-title-font-weight',
    consumer: 'calendar-view.title',
    property: 'font-weight',
    selector: '.wd-calendar-view__month-title'
  },
  'panel-title-color': {
    token: 'calendar-view-panel-title-color',
    consumer: 'calendar-view.title',
    property: 'color',
    selector: '.wd-calendar-view__panel-title'
  },
  'panel-title-font-size': {
    token: 'calendar-view-panel-title-font-size',
    consumer: 'calendar-view.title',
    property: 'font-size',
    selector: '.wd-calendar-view__panel-title'
  },
  'panel-title-font-weight': {
    token: 'calendar-view-panel-title-font-weight',
    consumer: 'calendar-view.title',
    property: 'font-weight',
    selector: '.wd-calendar-view__panel-title'
  },
  'time-box-shadow': {
    token: 'calendar-view-time-box-shadow',
    consumer: 'calendar-view.time-box',
    property: 'box-shadow',
    selector: '.wd-calendar-view__time'
  },
  'time-picker-color': {
    token: 'calendar-view-time-picker-color',
    consumer: 'calendar-view.time-picker',
    property: 'color',
    selector: '.wd-calendar-view__time-picker'
  },
  'time-picker-font-size': {
    token: 'calendar-view-time-picker-font-size',
    consumer: 'calendar-view.time-picker',
    property: 'font-size',
    selector: '.wd-calendar-view__time-picker'
  },
  'week-color': {
    token: 'calendar-view-week-color',
    consumer: 'calendar-view.week-text',
    property: 'color',
    selector: '.wd-calendar-view__week-text'
  },
  'week-font-size': {
    token: 'calendar-view-week-font-size',
    consumer: 'calendar-view.week-text',
    property: 'font-size',
    selector: '.wd-calendar-view__week-text'
  },
  'week-line-height': {
    token: 'calendar-view-week-line-height',
    consumer: 'calendar-view.week-text',
    property: 'line-height',
    selector: '.wd-calendar-view__week-text'
  },
  'year-panel-controls-padding-bottom': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-bottom',
    selector: '.wd-calendar-view__year-panel-controls'
  },
  'year-panel-controls-padding-left': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-left',
    selector: '.wd-calendar-view__year-panel-controls'
  },
  'year-panel-controls-padding-right': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-right',
    selector: '.wd-calendar-view__year-panel-controls'
  },
  'year-panel-controls-padding-top': {
    token: 'calendar-view-controls-padding',
    consumer: 'calendar-view.controls',
    property: 'padding-top',
    selector: '.wd-calendar-view__year-panel-controls'
  },
  'year-panel-title-color': {
    token: 'calendar-view-panel-title-color',
    consumer: 'calendar-view.title',
    property: 'color',
    selector: '.wd-calendar-view__year-panel-title'
  },
  'year-panel-title-font-size': {
    token: 'calendar-view-panel-title-font-size',
    consumer: 'calendar-view.title',
    property: 'font-size',
    selector: '.wd-calendar-view__year-panel-title'
  },
  'year-panel-title-font-weight': {
    token: 'calendar-view-panel-title-font-weight',
    consumer: 'calendar-view.title',
    property: 'font-weight',
    selector: '.wd-calendar-view__year-panel-title'
  },
  'year-title-color': {
    token: 'calendar-view-panel-title-color',
    consumer: 'calendar-view.title',
    property: 'color',
    selector: '.wd-calendar-view__year-title'
  },
  'year-title-font-size': {
    token: 'calendar-view-panel-title-font-size',
    consumer: 'calendar-view.title',
    property: 'font-size',
    selector: '.wd-calendar-view__year-title'
  },
  'year-title-font-weight': {
    token: 'calendar-view-panel-title-font-weight',
    consumer: 'calendar-view.title',
    property: 'font-weight',
    selector: '.wd-calendar-view__year-title'
  }
} as const satisfies ThemeRoleMap
