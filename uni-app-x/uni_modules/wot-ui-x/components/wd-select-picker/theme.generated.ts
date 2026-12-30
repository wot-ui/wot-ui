// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const selectPickerTheme = decodeThemeRoles(
  'select-picker-',
  '.wd-select-picker--',
  [
    'select-picker.label-active',
    'select-picker.content',
    'select-picker.footer',
    'select-picker.footer-padding',
    'select-picker.item',
    'select-picker.viewport',
    'select-picker.wrapper'
  ],
  ['color', 'opacity', 'border-top-color', 'padding', 'height', 'padding-left', 'padding-right'],
  {
    'active-label-color': [0, 0, 'select-picker-text-active-color', '.wd-select-picker__label--active-color'],
    'content-opacity': [1, 1, 'select-picker-loading-opacity', '.wd-select-picker__content--opacity'],
    'footer-border-color': [2, 2, '', '.wd-select-picker__footer--border-color'],
    'footer-padding': [3, 3, '', '.wd-select-picker__footer--padding'],
    'item-padding': [4, 3, '', '.wd-select-picker__item--padding'],
    'viewport-height': [5, 4, 'select-picker-wrapper-max-height', '.wd-select-picker__viewport--height'],
    'wrapper-padding-left': [6, 5, 'select-picker-wrapper-padding-horizontal', '.wd-select-picker__wrapper--padding'],
    'wrapper-padding-right': [6, 6, 'select-picker-wrapper-padding-horizontal', '.wd-select-picker__wrapper--padding']
  }
)
