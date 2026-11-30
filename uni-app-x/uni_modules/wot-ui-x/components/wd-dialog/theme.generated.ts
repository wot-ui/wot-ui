// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const dialogTheme = {
  'actions-padding': { token: 'dialog-actions-padding', consumer: 'dialog.actions', property: 'padding', selector: '.wd-dialog__actions--padding' },
  'actions-padding-vertical': {
    token: 'dialog-actions-padding-vertical',
    consumer: 'dialog.actions-vertical',
    property: 'padding',
    selector: '.wd-dialog__actions--vertical'
  },
  bg: { token: 'dialog-bg', consumer: 'dialog.container', property: 'background-color', selector: '.wd-dialog__container--bg' },
  'body-element-spacing': {
    token: 'dialog-body-element-spacing',
    consumer: 'dialog.content',
    property: 'margin-top',
    selector: '.wd-dialog__content--spacing'
  },
  'body-padding': { token: 'dialog-body-padding', consumer: 'dialog.body', property: 'padding', selector: '.wd-dialog__body--padding' },
  'close-icon-right': { token: 'dialog-close-icon-right', consumer: 'dialog.close', property: 'right', selector: '.wd-dialog__close--right' },
  'close-icon-top': { token: 'dialog-close-icon-top', consumer: 'dialog.close', property: 'top', selector: '.wd-dialog__close--top' },
  'content-color': { token: 'dialog-content-color', consumer: 'dialog.content-text', property: 'color', selector: '.wd-dialog__content-text--color' },
  'content-font-size': {
    token: 'dialog-content-font-size',
    consumer: 'dialog.content-text',
    property: 'font-size',
    selector: '.wd-dialog__content-text--font-size'
  },
  'content-input-error-color': {
    token: 'dialog-content-input-error-color',
    consumer: 'dialog.input-error-text',
    property: 'color',
    selector: '.wd-dialog__input-error-text--color'
  },
  'content-input-font-size': {
    token: 'dialog-content-input-font-size',
    consumer: 'dialog.input-error-text',
    property: 'font-size',
    selector: '.wd-dialog__input-error-text--font-size'
  },
  'content-input-line-height': {
    token: 'dialog-content-input-line-height',
    consumer: 'dialog.input-error-text',
    property: 'line-height',
    selector: '.wd-dialog__input-error-text--line-height'
  },
  'content-input-padding-top': {
    token: 'dialog-content-input-padding-top',
    consumer: 'dialog.content',
    property: 'padding-top',
    selector: '.wd-dialog__content--padding-top'
  },
  'content-line-height': {
    token: 'dialog-content-line-height',
    consumer: 'dialog.content-text',
    property: 'line-height',
    selector: '.wd-dialog__content-text--line-height'
  },
  'content-max-height': {
    token: 'dialog-content-max-height',
    consumer: 'dialog.scroll',
    property: 'max-height',
    selector: '.wd-dialog__scroll--max-height'
  },
  'content-spacing-large': {
    token: 'dialog-body-element-spacing-large',
    consumer: 'dialog.content',
    property: 'margin-top',
    selector: '.wd-dialog__content--spacing-large'
  },
  'icon-margin-bottom': {
    token: 'dialog-icon-margin-bottom',
    consumer: 'dialog.icon',
    property: 'margin-bottom',
    selector: '.wd-dialog__icon-margin-probe'
  },
  'img-border-radius': {
    token: 'dialog-img-border-radius',
    consumer: 'dialog.img',
    property: 'border-radius',
    selector: '.wd-dialog__img--border-radius'
  },
  'radius-bottom-left': {
    token: 'dialog-radius',
    consumer: 'dialog.container',
    property: 'border-bottom-left-radius',
    selector: '.wd-dialog__container--radius'
  },
  'radius-bottom-right': {
    token: 'dialog-radius',
    consumer: 'dialog.container',
    property: 'border-bottom-right-radius',
    selector: '.wd-dialog__container--radius'
  },
  'radius-top-left': {
    token: 'dialog-radius',
    consumer: 'dialog.container',
    property: 'border-top-left-radius',
    selector: '.wd-dialog__container--radius'
  },
  'radius-top-right': {
    token: 'dialog-radius',
    consumer: 'dialog.container',
    property: 'border-top-right-radius',
    selector: '.wd-dialog__container--radius'
  },
  'title-color': { token: 'dialog-title-color', consumer: 'dialog.title-text', property: 'color', selector: '.wd-dialog__title-text--color' },
  'title-font-size': {
    token: 'dialog-title-font-size',
    consumer: 'dialog.title-text',
    property: 'font-size',
    selector: '.wd-dialog__title-text--font-size'
  },
  'title-font-weight': {
    token: 'dialog-title-font-weight',
    consumer: 'dialog.title-text',
    property: 'font-weight',
    selector: '.wd-dialog__title-text--font-weight'
  },
  'title-line-height': {
    token: 'dialog-title-line-height',
    consumer: 'dialog.title-text',
    property: 'line-height',
    selector: '.wd-dialog__title-text--line-height'
  },
  'title-spacing-large': {
    token: 'dialog-body-element-spacing-large',
    consumer: 'dialog.title',
    property: 'margin-top',
    selector: '.wd-dialog__title--spacing-large'
  },
  width: { token: 'dialog-width', consumer: 'dialog.container', property: 'width', selector: '.wd-dialog__container--width' }
} as const satisfies ThemeRoleMap
