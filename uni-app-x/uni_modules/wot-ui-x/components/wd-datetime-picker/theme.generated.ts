// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const datetimePickerTheme = decodeThemeRoles(
  'datetime-picker-',
  '.wd-datetime-picker--',
  [
    'datetime-picker.action-text',
    'datetime-picker.range',
    'datetime-picker.range-text-active',
    'datetime-picker.range-text',
    'datetime-picker.range-item-active',
    'datetime-picker.range-item-placeholder',
    'datetime-picker.range-item',
    'datetime-picker.range-text-placeholder',
    'datetime-picker.range-separator',
    'datetime-picker.title-text',
    'datetime-picker.title'
  ],
  ['color', 'font-size', 'line-height', 'font-weight', 'border-bottom-color', 'padding', 'background-color', 'height', 'margin', 'width'],
  {
    'action-color': [0, 0, '', '.wd-datetime-picker__action-text'],
    'action-font-size': [0, 1, '', '.wd-datetime-picker__action-text'],
    'action-line-height': [0, 2, '', '.wd-datetime-picker__action-text'],
    'range-font-size': [1, 1, '', '.wd-datetime-picker__range'],
    'range-item-color': [2, 0, '', '.wd-datetime-picker__range-text--active'],
    'range-item-font-size': [3, 1, '', '.wd-datetime-picker__range-text'],
    'range-item-font-weight': [3, 3, '', '.wd-datetime-picker__range-text'],
    'range-item-line-color': [4, 4, '', '.wd-datetime-picker__range-item--active'],
    'range-item-line-height': [3, 2, '', '.wd-datetime-picker__range-text'],
    'range-item-line-placeholder-color': [5, 4, '', '.wd-datetime-picker__range-item--placeholder'],
    'range-item-padding': [6, 5, '', '.wd-datetime-picker__range-item'],
    'range-item-placeholder-color': [7, 0, '', '.wd-datetime-picker__range-text--placeholder'],
    'range-padding': [1, 5, '', '.wd-datetime-picker__range'],
    'range-separator-color': [8, 6, '', '.wd-datetime-picker__range-separator'],
    'range-separator-height': [8, 7, '', '.wd-datetime-picker__range-separator'],
    'range-separator-margin': [8, 8, '', '.wd-datetime-picker__range-separator'],
    'range-separator-width': [8, 9, '', '.wd-datetime-picker__range-separator'],
    'title-color': [9, 0, '', '.wd-datetime-picker__title-text'],
    'title-font-size': [9, 1, '', '.wd-datetime-picker__title-text'],
    'title-font-weight': [9, 3, '', '.wd-datetime-picker__title-text'],
    'title-height': [10, 7, '', '.wd-datetime-picker__title'],
    'title-line-height': [9, 2, '', '.wd-datetime-picker__title-text'],
    'title-padding': [10, 5, '', '.wd-datetime-picker__title']
  }
)
