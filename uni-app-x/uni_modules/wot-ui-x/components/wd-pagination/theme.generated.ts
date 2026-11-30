// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const paginationTheme = {
  bg: { token: 'pagination-bg', consumer: 'pagination.root', property: 'background-color', selector: '.wd-pagination' },
  'message-color': { token: 'pagination-message-color', consumer: 'pagination.message', property: 'color', selector: '.wd-pagination__message-text' },
  'message-font-size': {
    token: 'pagination-message-font-size',
    consumer: 'pagination.message',
    property: 'font-size',
    selector: '.wd-pagination__message-text'
  },
  'message-line-height': {
    token: 'pagination-message-line-height',
    consumer: 'pagination.message',
    property: 'line-height',
    selector: '.wd-pagination__message-text'
  },
  'message-margin-top': {
    token: 'pagination-message-margin-top',
    consumer: 'pagination.message',
    property: 'margin-top',
    selector: '.wd-pagination__message'
  },
  'nav-width': { token: 'pagination-nav-width', consumer: 'pagination.nav', property: 'min-width', selector: '.wd-pagination__nav' },
  padding: { token: 'pagination-padding', consumer: 'pagination.root', property: 'padding', selector: '.wd-pagination' },
  'size-color-separator': { token: 'pagination-size-color', consumer: 'pagination.size', property: 'color', selector: '.wd-pagination__separator' },
  'size-color-total': { token: 'pagination-size-color', consumer: 'pagination.size', property: 'color', selector: '.wd-pagination__total' },
  'size-current-color': {
    token: 'pagination-size-current-color',
    consumer: 'pagination.size',
    property: 'color',
    selector: '.wd-pagination__current'
  },
  'size-font-size-current': {
    token: 'pagination-size-font-size',
    consumer: 'pagination.size',
    property: 'font-size',
    selector: '.wd-pagination__current'
  },
  'size-font-size-separator': {
    token: 'pagination-size-font-size',
    consumer: 'pagination.size',
    property: 'font-size',
    selector: '.wd-pagination__separator'
  },
  'size-font-size-total': {
    token: 'pagination-size-font-size',
    consumer: 'pagination.size',
    property: 'font-size',
    selector: '.wd-pagination__total'
  },
  'size-line-height-current': {
    token: 'pagination-size-line-height',
    consumer: 'pagination.size',
    property: 'line-height',
    selector: '.wd-pagination__current'
  },
  'size-line-height-separator': {
    token: 'pagination-size-line-height',
    consumer: 'pagination.size',
    property: 'line-height',
    selector: '.wd-pagination__separator'
  },
  'size-line-height-total': {
    token: 'pagination-size-line-height',
    consumer: 'pagination.size',
    property: 'line-height',
    selector: '.wd-pagination__total'
  },
  'size-separator-margin': {
    token: 'pagination-size-separator-margin',
    consumer: 'pagination.size',
    property: 'margin',
    selector: '.wd-pagination__separator'
  }
} as const satisfies ThemeRoleMap
