// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const sortButtonTheme = {
  'down-icon-color': {
    token: 'sort-button-icon-color',
    consumer: 'sort-button.icon',
    property: 'color',
    selector: '.wd-sort-button__down-icon-probe'
  },
  'down-icon-color-active': {
    token: 'sort-button-icon-color-active',
    consumer: 'sort-button.icon',
    property: 'color',
    selector: '.wd-sort-button__down-icon-probe--active'
  },
  height: { token: 'sort-button-height', consumer: 'sort-button.root', property: 'height', selector: '.wd-sort-button' },
  'line-bottom': { token: 'sort-button-line-bottom', consumer: 'sort-button.line', property: 'bottom', selector: '.wd-sort-button__line' },
  'line-color': { token: 'sort-button-line-color', consumer: 'sort-button.line', property: 'background-color', selector: '.wd-sort-button__line' },
  'line-width': { token: 'sort-button-line-width', consumer: 'sort-button.line', property: 'width', selector: '.wd-sort-button__line' },
  'right-spacing-left': {
    token: 'sort-button-right-spacing-left',
    consumer: 'sort-button.right',
    property: 'margin-left',
    selector: '.wd-sort-button__right'
  },
  'text-color': { token: 'sort-button-color', consumer: 'sort-button.text', property: 'color', selector: '.wd-sort-button__text' },
  'text-color-active': {
    token: 'sort-button-color-active',
    consumer: 'sort-button.text',
    property: 'color',
    selector: '.wd-sort-button__text--active'
  },
  'text-font-size': { token: 'sort-button-text-font-size', consumer: 'sort-button.text', property: 'font-size', selector: '.wd-sort-button__text' },
  'text-font-weight-active': {
    token: 'sort-button-font-weight-active',
    consumer: 'sort-button.text',
    property: 'font-weight',
    selector: '.wd-sort-button__text--active'
  },
  'text-line-height': {
    token: 'sort-button-text-line-height',
    consumer: 'sort-button.text',
    property: 'line-height',
    selector: '.wd-sort-button__text'
  },
  'up-icon-color': { token: 'sort-button-icon-color', consumer: 'sort-button.icon', property: 'color', selector: '.wd-sort-button__up-icon-probe' },
  'up-icon-color-active': {
    token: 'sort-button-icon-color-active',
    consumer: 'sort-button.icon',
    property: 'color',
    selector: '.wd-sort-button__up-icon-probe--active'
  },
  'wrapper-color': { token: 'sort-button-color', consumer: 'sort-button.wrapper', property: 'color', selector: '.wd-sort-button__wrapper' },
  'wrapper-font-size': {
    token: 'sort-button-text-font-size',
    consumer: 'sort-button.wrapper',
    property: 'font-size',
    selector: '.wd-sort-button__wrapper'
  },
  'wrapper-line-height': {
    token: 'sort-button-text-line-height',
    consumer: 'sort-button.wrapper',
    property: 'line-height',
    selector: '.wd-sort-button__wrapper'
  }
} as const satisfies ThemeRoleMap
