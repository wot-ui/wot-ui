// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const calendarTheme = {
  bg: { token: 'calendar-bg', consumer: 'calendar.tabs', property: 'background-color', selector: '.wd-calendar__tabs--bg' },
  'confirm-border-color': {
    token: 'calendar-confirm-border-color',
    consumer: 'calendar.confirm',
    property: 'border-top-color',
    selector: '.wd-calendar__confirm--border-top-color'
  },
  'confirm-padding': {
    token: 'calendar-confirm-padding',
    consumer: 'calendar.confirm',
    property: 'padding',
    selector: '.wd-calendar__confirm--padding'
  },
  'range-font-size': {
    token: 'calendar-range-font-size',
    consumer: 'calendar.range',
    property: 'font-size',
    selector: '.wd-calendar__range--font-size'
  },
  'range-item-color': {
    token: 'calendar-range-item-color',
    consumer: 'calendar.range-text',
    property: 'color',
    selector: '.wd-calendar__range-text--color'
  },
  'range-item-color-placeholder': {
    token: 'calendar-range-item-color-placeholder',
    consumer: 'calendar.range-text-placeholder',
    property: 'color',
    selector: '.wd-calendar__range-text--color-placeholder'
  },
  'range-item-font-size': {
    token: 'calendar-range-item-font-size',
    consumer: 'calendar.range-text',
    property: 'font-size',
    selector: '.wd-calendar__range-text--font-size'
  },
  'range-item-font-weight': {
    token: 'calendar-range-item-font-weight',
    consumer: 'calendar.range-text',
    property: 'font-weight',
    selector: '.wd-calendar__range-text--font-weight'
  },
  'range-item-line-color': {
    token: 'calendar-range-item-line-color',
    consumer: 'calendar.range-item',
    property: 'border-bottom-color',
    selector: '.wd-calendar__range-item--border-bottom-color'
  },
  'range-item-line-color-placeholder': {
    token: 'calendar-range-item-line-color-placeholder',
    consumer: 'calendar.range-item-placeholder',
    property: 'border-bottom-color',
    selector: '.wd-calendar__range-item--border-bottom-color-placeholder'
  },
  'range-item-line-height': {
    token: 'calendar-range-item-line-height',
    consumer: 'calendar.range-text',
    property: 'line-height',
    selector: '.wd-calendar__range-text--line-height'
  },
  'range-item-padding': {
    token: 'calendar-range-item-padding',
    consumer: 'calendar.range-item',
    property: 'padding',
    selector: '.wd-calendar__range-item--padding'
  },
  'range-padding': { token: 'calendar-range-padding', consumer: 'calendar.range', property: 'padding', selector: '.wd-calendar__range--padding' },
  'range-separator-color': {
    token: 'calendar-range-separator-color',
    consumer: 'calendar.range-separator',
    property: 'background-color',
    selector: '.wd-calendar__range-separator--bg'
  },
  'range-separator-height': {
    token: 'calendar-range-separator-height',
    consumer: 'calendar.range-separator',
    property: 'height',
    selector: '.wd-calendar__range-separator--height'
  },
  'range-separator-margin': {
    token: 'calendar-range-separator-margin',
    consumer: 'calendar.range-separator',
    property: 'margin',
    selector: '.wd-calendar__range-separator--margin'
  },
  'range-separator-width': {
    token: 'calendar-range-separator-width',
    consumer: 'calendar.range-separator',
    property: 'width',
    selector: '.wd-calendar__range-separator--width'
  },
  'shortcuts-padding': {
    token: 'calendar-shortcuts-padding',
    consumer: 'calendar.shortcuts',
    property: 'padding',
    selector: '.wd-calendar__shortcuts--padding'
  },
  'tabs-padding': { token: 'calendar-tabs-padding', consumer: 'calendar.tabs', property: 'padding', selector: '.wd-calendar__tabs--padding' },
  'tabs-width': { token: 'calendar-tabs-width', consumer: 'calendar.tabs', property: 'width', selector: '.wd-calendar__tabs--width' },
  'tag-spacing-right': {
    token: 'calendar-tag-spacing-right',
    consumer: 'calendar.tag',
    property: 'margin-right',
    selector: '.wd-calendar__tag--margin-right'
  }
} as const satisfies ThemeRoleMap
