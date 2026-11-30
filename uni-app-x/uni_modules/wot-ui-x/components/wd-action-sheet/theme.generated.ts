// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const actionSheetTheme = {
  'action-active-bg': {
    token: 'action-sheet-active-bg',
    consumer: 'action-sheet.action',
    property: 'background-color',
    selector: '.wd-action-sheet__action--active-bg'
  },
  'action-bg': {
    token: 'action-sheet-action-bg',
    consumer: 'action-sheet.action-loading',
    property: 'background-color',
    selector: '.wd-action-sheet__action--bg'
  },
  'action-color': {
    token: 'action-sheet-action-color',
    consumer: 'action-sheet.action-color',
    property: 'color',
    selector: '.wd-action-sheet__name--color'
  },
  'action-font-size': {
    token: 'action-sheet-action-font-size',
    consumer: 'action-sheet.action-font-size',
    property: 'font-size',
    selector: '.wd-action-sheet__name--font-size'
  },
  'action-line-height': {
    token: 'action-sheet-action-line-height',
    consumer: 'action-sheet.action-line-height',
    property: 'line-height',
    selector: '.wd-action-sheet__name--line-height'
  },
  'action-padding': {
    token: 'action-sheet-action-padding',
    consumer: 'action-sheet.action-padding',
    property: 'padding',
    selector: '.wd-action-sheet__action--padding'
  },
  bg: { token: 'action-sheet-bg', consumer: 'action-sheet.bg', property: 'background-color', selector: '.wd-action-sheet--bg' },
  'cancel-active-bg': {
    token: 'action-sheet-active-bg',
    consumer: 'action-sheet.cancel',
    property: 'background-color',
    selector: '.wd-action-sheet__cancel--active-bg'
  },
  'cancel-bg': {
    token: 'action-sheet-cancel-bg',
    consumer: 'action-sheet.cancel-bg',
    property: 'background-color',
    selector: '.wd-action-sheet__cancel--bg'
  },
  'cancel-color': {
    token: 'action-sheet-cancel-color',
    consumer: 'action-sheet.cancel-color',
    property: 'color',
    selector: '.wd-action-sheet__cancel-text--color'
  },
  'cancel-font-size': {
    token: 'action-sheet-cancel-font-size',
    consumer: 'action-sheet.cancel-font-size',
    property: 'font-size',
    selector: '.wd-action-sheet__cancel-text--font-size'
  },
  'cancel-line-height': {
    token: 'action-sheet-cancel-line-height',
    consumer: 'action-sheet.cancel-line-height',
    property: 'line-height',
    selector: '.wd-action-sheet__cancel-text--line-height'
  },
  'cancel-padding': {
    token: 'action-sheet-cancel-padding',
    consumer: 'action-sheet.cancel-padding',
    property: 'padding',
    selector: '.wd-action-sheet__cancel--padding'
  },
  'close-right': {
    token: 'action-sheet-close-right',
    consumer: 'action-sheet.close-right',
    property: 'right',
    selector: '.wd-action-sheet__close--right'
  },
  'description-color': {
    token: 'action-sheet-description-color',
    consumer: 'action-sheet.description-color',
    property: 'color',
    selector: '.wd-action-sheet__description--color'
  },
  'description-font-size': {
    token: 'action-sheet-description-font-size',
    consumer: 'action-sheet.description-font-size',
    property: 'font-size',
    selector: '.wd-action-sheet__description--font-size'
  },
  'description-line-height': {
    token: 'action-sheet-description-line-height',
    consumer: 'action-sheet.description-line-height',
    property: 'line-height',
    selector: '.wd-action-sheet__description--line-height'
  },
  'description-margin-top': {
    token: 'action-sheet-description-margin-top',
    consumer: 'action-sheet.description-margin-top',
    property: 'margin-top',
    selector: '.wd-action-sheet__description--margin-top'
  },
  'disabled-color': {
    token: 'action-sheet-disabled-color',
    consumer: 'action-sheet.disabled-color',
    property: 'color',
    selector: '.wd-action-sheet__name--disabled-color'
  },
  'gap-bg': { token: 'action-sheet-gap-bg', consumer: 'action-sheet.gap-bg', property: 'background-color', selector: '.wd-action-sheet__gap--bg' },
  'gap-height': {
    token: 'action-sheet-gap-height',
    consumer: 'action-sheet.gap-height',
    property: 'height',
    selector: '.wd-action-sheet__gap--height'
  },
  'panel-bg': {
    token: 'action-sheet-panel-bg',
    consumer: 'action-sheet.panel-bg',
    property: 'background-color',
    selector: '.wd-action-sheet__panels-wrap--bg'
  },
  'panel-padding': {
    token: 'action-sheet-panel-padding',
    consumer: 'action-sheet.panel-padding',
    property: 'padding',
    selector: '.wd-action-sheet__panel--padding'
  },
  'panel-title-color': {
    token: 'action-sheet-panel-title-color',
    consumer: 'action-sheet.panel-title-color',
    property: 'color',
    selector: '.wd-action-sheet__panel-title--color'
  },
  'panel-title-font-size': {
    token: 'action-sheet-panel-title-font-size',
    consumer: 'action-sheet.panel-title-font-size',
    property: 'font-size',
    selector: '.wd-action-sheet__panel-title--font-size'
  },
  'panel-title-line-height': {
    token: 'action-sheet-panel-title-line-height',
    consumer: 'action-sheet.panel-title-line-height',
    property: 'line-height',
    selector: '.wd-action-sheet__panel-title--line-height'
  },
  'panels-padding': {
    token: 'action-sheet-panels-padding',
    consumer: 'action-sheet.panels-padding',
    property: 'padding',
    selector: '.wd-action-sheet__panels--padding'
  },
  'panels-wrap-padding': {
    token: 'action-sheet-panels-wrap-padding',
    consumer: 'action-sheet.panels-wrap-padding',
    property: 'padding',
    selector: '.wd-action-sheet__panels-wrap--padding'
  },
  'title-bg': {
    token: 'action-sheet-title-bg',
    consumer: 'action-sheet.title-bg',
    property: 'background-color',
    selector: '.wd-action-sheet__title--bg'
  },
  'title-color': {
    token: 'action-sheet-title-color',
    consumer: 'action-sheet.title-color',
    property: 'color',
    selector: '.wd-action-sheet__title-text--color'
  },
  'title-font-size': {
    token: 'action-sheet-title-font-size',
    consumer: 'action-sheet.title-font-size',
    property: 'font-size',
    selector: '.wd-action-sheet__title-text--font-size'
  },
  'title-font-weight': {
    token: 'action-sheet-title-font-weight',
    consumer: 'action-sheet.title-font-weight',
    property: 'font-weight',
    selector: '.wd-action-sheet__title-text--font-weight'
  },
  'title-height': {
    token: 'action-sheet-title-height',
    consumer: 'action-sheet.title-height',
    property: 'height',
    selector: '.wd-action-sheet__title--height'
  },
  'title-line-height': {
    token: 'action-sheet-title-line-height',
    consumer: 'action-sheet.title-line-height',
    property: 'line-height',
    selector: '.wd-action-sheet__title-text--line-height'
  }
} as const satisfies ThemeRoleMap
