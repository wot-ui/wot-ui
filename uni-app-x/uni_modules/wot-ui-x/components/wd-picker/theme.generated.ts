// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const pickerTheme = {
  'action-height': { token: 'picker-toolbar-height', consumer: 'picker.action', property: 'height', selector: '.wd-picker__action--height' },
  bg: { token: 'picker-bg', consumer: 'picker.wraper', property: 'background-color', selector: '.wd-picker__wraper--bg' },
  'cancel-color': {
    token: 'picker-action-color-cancel',
    consumer: 'picker.action-cancel-text',
    property: 'color',
    selector: '.wd-picker__action-text--cancel-color'
  },
  'cancel-font-size': {
    token: 'picker-action-font-size',
    consumer: 'picker.action-cancel-text',
    property: 'font-size',
    selector: '.wd-picker__action-text--cancel-font-size'
  },
  'cancel-line-height': {
    token: 'picker-toolbar-height',
    consumer: 'picker.action-cancel-text',
    property: 'line-height',
    selector: '.wd-picker__action-text--cancel-line-height'
  },
  'confirm-color': {
    token: 'picker-action-color-confirm',
    consumer: 'picker.action-confirm-text',
    property: 'color',
    selector: '.wd-picker__action-text--confirm-color'
  },
  'confirm-font-size': {
    token: 'picker-action-font-size',
    consumer: 'picker.action-confirm-text',
    property: 'font-size',
    selector: '.wd-picker__action-text--confirm-font-size'
  },
  'confirm-line-height': {
    token: 'picker-toolbar-height',
    consumer: 'picker.action-confirm-text',
    property: 'line-height',
    selector: '.wd-picker__action-text--confirm-line-height'
  },
  'title-color': { token: 'picker-title-color', consumer: 'picker.title-text', property: 'color', selector: '.wd-picker__title-text--color' },
  'title-font-size': {
    token: 'picker-title-font-size',
    consumer: 'picker.title-text-font-size',
    property: 'font-size',
    selector: '.wd-picker__title-text--font-size'
  },
  'title-font-weight': {
    token: 'picker-title-font-weight',
    consumer: 'picker.title-text-font-weight',
    property: 'font-weight',
    selector: '.wd-picker__title-text--font-weight'
  },
  'title-line-height': {
    token: 'picker-title-line-height',
    consumer: 'picker.title-text-line-height',
    property: 'line-height',
    selector: '.wd-picker__title-text--line-height'
  },
  'toolbar-height': { token: 'picker-toolbar-height', consumer: 'picker.toolbar', property: 'height', selector: '.wd-picker__toolbar--height' }
} as const satisfies ThemeRoleMap
