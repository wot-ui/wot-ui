// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const collapseItemTheme = {
  'arrow-color': { token: 'collapse-item-arrow-color', consumer: 'collapse-item.icon', property: 'color', selector: '.wd-collapse-item__icon-probe' },
  'arrow-font-size': {
    token: 'collapse-item-arrow-size',
    consumer: 'collapse-item.icon',
    property: 'font-size',
    selector: '.wd-collapse-item__icon-size-probe'
  },
  'body-color': { token: 'collapse-item-body-color', consumer: 'collapse-item.body', property: 'color', selector: '.wd-collapse-item__body' },
  'body-font-size': {
    token: 'collapse-item-body-font-size',
    consumer: 'collapse-item.body',
    property: 'font-size',
    selector: '.wd-collapse-item__body'
  },
  'body-line-height': {
    token: 'collapse-item-body-line-height',
    consumer: 'collapse-item.body',
    property: 'line-height',
    selector: '.wd-collapse-item__body'
  },
  'body-padding': { token: 'collapse-item-body-padding', consumer: 'collapse-item.body', property: 'padding', selector: '.wd-collapse-item__body' },
  'header-padding': {
    token: 'collapse-item-header-padding',
    consumer: 'collapse-item.header',
    property: 'padding',
    selector: '.wd-collapse-item__header'
  },
  'title-color': { token: 'collapse-item-title-color', consumer: 'collapse-item.title', property: 'color', selector: '.wd-collapse-item__title' },
  'title-font-size': {
    token: 'collapse-item-title-font-size',
    consumer: 'collapse-item.title',
    property: 'font-size',
    selector: '.wd-collapse-item__title'
  },
  'title-line-height': {
    token: 'collapse-item-title-line-height',
    consumer: 'collapse-item.title',
    property: 'line-height',
    selector: '.wd-collapse-item__title'
  }
} as const satisfies ThemeRoleMap
