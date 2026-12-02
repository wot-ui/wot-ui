// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tabsTheme = {
  duration: { token: 'tabs-duration', consumer: 'tabs.map-arrow', property: 'transition-duration', selector: '.wd-tabs__map-arrow' },
  'map-body-bg': { token: 'tabs-map-body-bg', consumer: 'tabs.map-body', property: 'background-color', selector: '.wd-tabs__map-body' },
  'map-body-padding': { token: 'tabs-map-body-padding', consumer: 'tabs.map-body', property: 'padding', selector: '.wd-tabs__map-body' },
  'map-btn-before-bg': {
    token: 'tabs-map-btn-before-bg',
    consumer: 'tabs.map-fade',
    property: 'background-image',
    selector: '.wd-tabs__map-fade--gradient'
  },
  'map-btn-height': { token: 'tabs-map-btn-height', consumer: 'tabs.map-toggle', property: 'height', selector: '.wd-tabs__map-btn' },
  'map-btn-width': { token: 'tabs-map-btn-width', consumer: 'tabs.map-toggle', property: 'width', selector: '.wd-tabs__map-btn' },
  'map-color': { token: 'tabs-map-color', consumer: 'tabs.map-title', property: 'color', selector: '.wd-tabs__map-title' },
  'map-header-font-size': { token: 'tabs-map-header-font-size', consumer: 'tabs.map-title', property: 'font-size', selector: '.wd-tabs__map-title' },
  'map-header-line-height': {
    token: 'tabs-map-header-line-height',
    consumer: 'tabs.map-title',
    property: 'line-height',
    selector: '.wd-tabs__map-title'
  },
  'map-header-padding': { token: 'tabs-map-header-padding', consumer: 'tabs.map-header', property: 'padding', selector: '.wd-tabs__map-header' },
  'map-modal-bg': { token: 'tabs-map-modal-bg', consumer: 'tabs.mask', property: 'background-color', selector: '.wd-tabs__mask' },
  'map-nav-btn-bg': { token: 'tabs-map-nav-btn-bg', consumer: 'tabs.map-choice', property: 'background-color', selector: '.wd-tabs__map-nav-item' },
  'map-nav-btn-color': { token: 'tabs-map-nav-btn-color', consumer: 'tabs.map-choice-label', property: 'color', selector: '.wd-tabs__map-nav-btn' },
  'map-nav-btn-disabled-opacity': {
    token: 'tabs-map-nav-btn-disabled-opacity',
    consumer: 'tabs.map-choice-disabled',
    property: 'opacity',
    selector: '.wd-tabs__map-nav-item--disabled'
  },
  'map-nav-btn-font-size': {
    token: 'tabs-map-nav-btn-font-size',
    consumer: 'tabs.map-choice-label',
    property: 'font-size',
    selector: '.wd-tabs__map-nav-btn'
  },
  'map-nav-btn-gap': { token: 'tabs-map-nav-btn-gap', consumer: 'tabs.map-cell', property: 'margin-right', selector: '.wd-tabs__map-cell--spaced' },
  'map-nav-btn-line-height': {
    token: 'tabs-map-nav-btn-line-height',
    consumer: 'tabs.map-choice-label',
    property: 'line-height',
    selector: '.wd-tabs__map-nav-btn'
  },
  'map-nav-btn-padding': { token: 'tabs-map-nav-btn-padding', consumer: 'tabs.map-choice', property: 'padding', selector: '.wd-tabs__map-nav-item' },
  'map-nav-btn-radius': {
    token: 'tabs-map-nav-btn-radius',
    consumer: 'tabs.map-choice',
    property: 'border-radius',
    selector: '.wd-tabs__map-nav-item'
  },
  'map-row-gap': { token: 'tabs-map-nav-btn-gap', consumer: 'tabs.map-row', property: 'margin-top', selector: '.wd-tabs__map-row--spaced' },
  'nav-bg': { token: 'tabs-nav-bg', consumer: 'tabs.root', property: 'background-color', selector: '.wd-tabs' },
  'nav-color': { token: 'tabs-nav-color', consumer: 'tabs.title', property: 'color', selector: '.wd-tabs__title--nav-color' },
  'nav-color-active': { token: 'tabs-nav-color-active', consumer: 'tabs.title', property: 'color', selector: '.wd-tabs__title--nav-color-active' },
  'nav-color-disabled': {
    token: 'tabs-nav-color-disabled',
    consumer: 'tabs.title',
    property: 'color',
    selector: '.wd-tabs__title--nav-color-disabled'
  },
  'nav-font-weight-active': {
    token: 'tabs-nav-font-weight-active',
    consumer: 'tabs.title',
    property: 'font-weight',
    selector: '.wd-tabs__title--nav-font-weight-active'
  },
  'nav-item-font-size': { token: 'tabs-nav-item-font-size', consumer: 'tabs.title', property: 'font-size', selector: '.wd-tabs__title' },
  'nav-item-line-height': { token: 'tabs-nav-item-line-height', consumer: 'tabs.title', property: 'line-height', selector: '.wd-tabs__title' },
  'nav-item-padding': { token: 'tabs-nav-item-padding', consumer: 'tabs.item', property: 'padding', selector: '.wd-tabs__nav-item' },
  'nav-line-bg': { token: 'tabs-nav-line-bg', consumer: 'tabs.line', property: 'background-color', selector: '.wd-tabs__line' },
  'nav-line-bottom': { token: 'tabs-nav-line-bottom', consumer: 'tabs.line', property: 'bottom', selector: '.wd-tabs__line--nav-line-bottom' },
  'nav-line-height': { token: 'tabs-nav-line-height', consumer: 'tabs.line', property: 'height', selector: '.wd-tabs__line--nav-line-height' },
  'nav-line-width': { token: 'tabs-nav-line-width', consumer: 'tabs.line', property: 'width', selector: '.wd-tabs__line--nav-line-width' },
  'nav-sticky-width': { token: 'tabs-nav-sticky-width', consumer: 'tabs.header', property: 'width', selector: '.wd-tabs__header--sticky' }
} as const satisfies ThemeRoleMap
