// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const calendarTheme = decodeThemeRoles(
  'calendar-',
  '.wd-calendar--',
  [
    'calendar.tabs',
    'calendar.confirm',
    'calendar.range',
    'calendar.range-text',
    'calendar.range-text-placeholder',
    'calendar.range-item',
    'calendar.range-item-placeholder',
    'calendar.range-separator',
    'calendar.shortcuts',
    'calendar.tag'
  ],
  [
    'background-color',
    'border-top-color',
    'padding',
    'font-size',
    'color',
    'font-weight',
    'border-bottom-color',
    'line-height',
    'height',
    'margin',
    'width',
    'margin-right'
  ],
  {
    bg: [0, 0, '', '.wd-calendar__tabs--bg'],
    'confirm-border-color': [1, 1, '', '.wd-calendar__confirm--border-top-color'],
    'confirm-padding': [1, 2, '', '.wd-calendar__confirm--padding'],
    'range-font-size': [2, 3, '', '.wd-calendar__range--font-size'],
    'range-item-color': [3, 4, '', '.wd-calendar__range-text--color'],
    'range-item-color-placeholder': [4, 4, '', '.wd-calendar__range-text--color-placeholder'],
    'range-item-font-size': [3, 3, '', '.wd-calendar__range-text--font-size'],
    'range-item-font-weight': [3, 5, '', '.wd-calendar__range-text--font-weight'],
    'range-item-line-color': [5, 6, '', '.wd-calendar__range-item--border-bottom-color'],
    'range-item-line-color-placeholder': [6, 6, '', '.wd-calendar__range-item--border-bottom-color-placeholder'],
    'range-item-line-height': [3, 7, '', '.wd-calendar__range-text--line-height'],
    'range-item-padding': [5, 2, '', '.wd-calendar__range-item--padding'],
    'range-padding': [2, 2, '', '.wd-calendar__range--padding'],
    'range-separator-color': [7, 0, '', '.wd-calendar__range-separator--bg'],
    'range-separator-height': [7, 8, '', '.wd-calendar__range-separator--height'],
    'range-separator-margin': [7, 9, '', '.wd-calendar__range-separator--margin'],
    'range-separator-width': [7, 10, '', '.wd-calendar__range-separator--width'],
    'shortcuts-padding': [8, 2, '', '.wd-calendar__shortcuts--padding'],
    'tabs-padding': [0, 2, '', '.wd-calendar__tabs--padding'],
    'tabs-width': [0, 10, '', '.wd-calendar__tabs--width'],
    'tag-spacing-right': [9, 11, '', '.wd-calendar__tag--margin-right']
  }
)
