// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const sidebarItemTheme = {
  bg: { token: 'sidebar-item-bg', consumer: 'sidebar-item.root', property: 'background-color', selector: '.wd-sidebar-item--bg' },
  'bg-active': {
    token: 'sidebar-item-bg-active',
    consumer: 'sidebar-item.root',
    property: 'background-color',
    selector: '.wd-sidebar-item--bg-active'
  },
  color: { token: 'sidebar-item-color', consumer: 'sidebar-item.root', property: 'color', selector: '.wd-sidebar-item' },
  'color-active': {
    token: 'sidebar-item-color-active',
    consumer: 'sidebar-item.root',
    property: 'color',
    selector: '.wd-sidebar-item--color-active'
  },
  'color-disabled': {
    token: 'sidebar-item-color-disabled',
    consumer: 'sidebar-item.root',
    property: 'color',
    selector: '.wd-sidebar-item--color-disabled'
  },
  'font-size': { token: 'sidebar-item-font-size', consumer: 'sidebar-item.root', property: 'font-size', selector: '.wd-sidebar-item' },
  'font-weight-active': {
    token: 'sidebar-item-font-weight-active',
    consumer: 'sidebar-item.label',
    property: 'font-weight',
    selector: '.wd-sidebar-item__label--font-weight-active'
  },
  'icon-margin-right': {
    token: 'sidebar-item-icon-margin-right',
    consumer: 'sidebar-item.icon',
    property: 'margin-right',
    selector: '.wd-sidebar-item__icon-margin-probe'
  },
  'icon-size': {
    token: 'sidebar-item-icon-size',
    consumer: 'sidebar-item.icon',
    property: 'font-size',
    selector: '.wd-sidebar-item__icon-size-probe'
  },
  'indicator-color': {
    token: 'sidebar-item-color-active',
    consumer: 'sidebar-item.indicator',
    property: 'background-color',
    selector: '.wd-sidebar-item__indicator'
  },
  'indicator-height': {
    token: 'sidebar-item-indicator-height',
    consumer: 'sidebar-item.indicator',
    property: 'height',
    selector: '.wd-sidebar-item__indicator'
  },
  'indicator-radius': {
    token: 'sidebar-item-indicator-width',
    consumer: 'sidebar-item.indicator',
    property: 'border-radius',
    selector: '.wd-sidebar-item__indicator'
  },
  'indicator-width': {
    token: 'sidebar-item-indicator-width',
    consumer: 'sidebar-item.indicator',
    property: 'width',
    selector: '.wd-sidebar-item__indicator'
  },
  'label-color': { token: 'sidebar-item-color', consumer: 'sidebar-item.label', property: 'color', selector: '.wd-sidebar-item__label' },
  'label-color-active': {
    token: 'sidebar-item-color-active',
    consumer: 'sidebar-item.label',
    property: 'color',
    selector: '.wd-sidebar-item__label--color-active'
  },
  'label-color-disabled': {
    token: 'sidebar-item-color-disabled',
    consumer: 'sidebar-item.label',
    property: 'color',
    selector: '.wd-sidebar-item__label--color-disabled'
  },
  'label-font-size': { token: 'sidebar-item-font-size', consumer: 'sidebar-item.label', property: 'font-size', selector: '.wd-sidebar-item__label' },
  'label-line-height': {
    token: 'sidebar-item-line-height',
    consumer: 'sidebar-item.label',
    property: 'line-height',
    selector: '.wd-sidebar-item__label'
  },
  'line-height': { token: 'sidebar-item-line-height', consumer: 'sidebar-item.root', property: 'line-height', selector: '.wd-sidebar-item' },
  'min-height': { token: 'sidebar-item-min-height', consumer: 'sidebar-item.root', property: 'min-height', selector: '.wd-sidebar-item' },
  padding: { token: 'sidebar-item-padding', consumer: 'sidebar-item.content', property: 'padding', selector: '.wd-sidebar-item__content' },
  'prefix-radius': {
    token: 'sidebar-item-border-radius',
    consumer: 'sidebar-item.root',
    property: 'border-bottom-right-radius',
    selector: '.wd-sidebar-item--prefix'
  },
  'suffix-radius': {
    token: 'sidebar-item-border-radius',
    consumer: 'sidebar-item.root',
    property: 'border-top-right-radius',
    selector: '.wd-sidebar-item--suffix'
  }
} as const satisfies ThemeRoleMap
