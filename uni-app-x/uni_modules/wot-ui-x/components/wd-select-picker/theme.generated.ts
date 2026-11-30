// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const selectPickerTheme = {
  'active-label-color': {
    token: 'select-picker-text-active-color',
    consumer: 'select-picker.label-active',
    property: 'color',
    selector: '.wd-select-picker__label--active-color'
  },
  'content-opacity': {
    token: 'select-picker-loading-opacity',
    consumer: 'select-picker.content',
    property: 'opacity',
    selector: '.wd-select-picker__content--opacity'
  },
  'footer-border-color': {
    token: 'select-picker-footer-border-color',
    consumer: 'select-picker.footer',
    property: 'border-top-color',
    selector: '.wd-select-picker__footer--border-color'
  },
  'footer-padding': {
    token: 'select-picker-footer-padding',
    consumer: 'select-picker.footer-padding',
    property: 'padding',
    selector: '.wd-select-picker__footer--padding'
  },
  'item-padding': {
    token: 'select-picker-item-padding',
    consumer: 'select-picker.item',
    property: 'padding',
    selector: '.wd-select-picker__item--padding'
  },
  'viewport-height': {
    token: 'select-picker-wrapper-max-height',
    consumer: 'select-picker.viewport',
    property: 'height',
    selector: '.wd-select-picker__viewport--height'
  },
  'wrapper-padding-left': {
    token: 'select-picker-wrapper-padding-horizontal',
    consumer: 'select-picker.wrapper',
    property: 'padding-left',
    selector: '.wd-select-picker__wrapper--padding'
  },
  'wrapper-padding-right': {
    token: 'select-picker-wrapper-padding-horizontal',
    consumer: 'select-picker.wrapper',
    property: 'padding-right',
    selector: '.wd-select-picker__wrapper--padding'
  }
} as const satisfies ThemeRoleMap
