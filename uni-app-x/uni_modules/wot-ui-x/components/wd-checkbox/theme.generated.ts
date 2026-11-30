// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const checkboxTheme = {
  'button-bg-checked': {
    token: 'checkbox-button-bg-checked',
    consumer: 'checkbox.button',
    property: 'background-color',
    selector: '.wd-checkbox--button-bg-checked'
  },
  'button-border-checked': {
    token: 'checkbox-color-checked',
    consumer: 'checkbox.button',
    property: 'border-color',
    selector: '.wd-checkbox--button-border-checked'
  },
  'button-border-color': {
    token: 'checkbox-button-bg',
    consumer: 'checkbox.button',
    property: 'border-color',
    selector: '.wd-checkbox--button-border'
  },
  'button-border-radius': {
    token: 'checkbox-button-border-radius',
    consumer: 'checkbox.button',
    property: 'border-radius',
    selector: '.wd-checkbox--button-radius'
  },
  'button-border-width': {
    token: 'checkbox-button-border-width',
    consumer: 'checkbox.button',
    property: 'border-width',
    selector: '.wd-checkbox--button-border-width'
  },
  'button-color-checked': {
    token: 'checkbox-color-checked',
    consumer: 'checkbox.button',
    property: 'color',
    selector: '.wd-checkbox--button-color-checked'
  },
  'button-font-size': {
    token: 'checkbox-button-font-size',
    consumer: 'checkbox.button',
    property: 'font-size',
    selector: '.wd-checkbox--button-font-size'
  },
  'button-icon-color': {
    token: 'checkbox-button-icon-color',
    consumer: 'checkbox.icon',
    property: 'color',
    selector: '.wd-checkbox__icon--button-color'
  },
  'button-icon-font-size': {
    token: 'checkbox-button-icon-size',
    consumer: 'checkbox.icon',
    property: 'font-size',
    selector: '.wd-checkbox__icon--button-size'
  },
  'button-icon-height': {
    token: 'checkbox-button-icon-size',
    consumer: 'checkbox.icon',
    property: 'height',
    selector: '.wd-checkbox__icon--button-size'
  },
  'button-icon-left': {
    token: 'checkbox-button-icon-left',
    consumer: 'checkbox.button-icon',
    property: 'left',
    selector: '.wd-checkbox__icon--button-left'
  },
  'button-icon-right': {
    token: 'checkbox-button-icon-right',
    consumer: 'checkbox.button-icon',
    property: 'right',
    selector: '.wd-checkbox__icon--button-right'
  },
  'button-icon-top': {
    token: 'checkbox-button-icon-top',
    consumer: 'checkbox.button-icon',
    property: 'top',
    selector: '.wd-checkbox__icon--button-top'
  },
  'button-icon-width': {
    token: 'checkbox-button-icon-size',
    consumer: 'checkbox.icon',
    property: 'width',
    selector: '.wd-checkbox__icon--button-size'
  },
  'button-line-height': {
    token: 'checkbox-button-line-height',
    consumer: 'checkbox.button',
    property: 'line-height',
    selector: '.wd-checkbox--button-line-height'
  },
  'button-margin': { token: 'checkbox-button-margin', consumer: 'checkbox.button', property: 'margin', selector: '.wd-checkbox--button-margin' },
  'button-max-width': {
    token: 'checkbox-button-max-width',
    consumer: 'checkbox.button',
    property: 'max-width',
    selector: '.wd-checkbox--button-max-width'
  },
  'button-min-width': {
    token: 'checkbox-button-min-width',
    consumer: 'checkbox.button',
    property: 'min-width',
    selector: '.wd-checkbox--button-min-width'
  },
  'button-padding': {
    token: 'checkbox-button-padding',
    consumer: 'checkbox.label-gap',
    property: 'padding',
    selector: '.wd-checkbox__label--button-padding'
  },
  'button-shape-border-radius': {
    token: 'checkbox-button-shape-border-radius',
    consumer: 'checkbox.shape',
    property: 'border-radius',
    selector: '.wd-checkbox__shape--radius'
  },
  'button-shape-left': { token: 'checkbox-button-shape-left', consumer: 'checkbox.shape', property: 'left', selector: '.wd-checkbox__shape--left' },
  'button-shape-right': {
    token: 'checkbox-button-shape-right',
    consumer: 'checkbox.shape',
    property: 'right',
    selector: '.wd-checkbox__shape--right'
  },
  'button-shape-top': { token: 'checkbox-button-shape-top', consumer: 'checkbox.shape', property: 'top', selector: '.wd-checkbox__shape--top' },
  'horizontal-margin': {
    token: 'checkbox-horizontal-margin',
    consumer: 'checkbox.member',
    property: 'margin',
    selector: '.wd-checkbox--member-margin'
  },
  'icon-checked': { token: 'checkbox-color-checked', consumer: 'checkbox.icon', property: 'color', selector: '.wd-checkbox__icon--checked' },
  'icon-font-size': { token: 'checkbox-icon-size', consumer: 'checkbox.icon', property: 'font-size', selector: '.wd-checkbox__icon--size' },
  'icon-height': { token: 'checkbox-icon-size', consumer: 'checkbox.icon', property: 'height', selector: '.wd-checkbox__icon--size' },
  'icon-width': { token: 'checkbox-icon-size', consumer: 'checkbox.icon', property: 'width', selector: '.wd-checkbox__icon--size' },
  'label-button-font-size': {
    token: 'checkbox-button-font-size',
    consumer: 'checkbox.label',
    property: 'font-size',
    selector: '.wd-checkbox__label-text--button-font-size'
  },
  'label-button-line-height': {
    token: 'checkbox-button-line-height',
    consumer: 'checkbox.label',
    property: 'line-height',
    selector: '.wd-checkbox__label-text--button-line-height'
  },
  'label-color': { token: 'checkbox-label-color', consumer: 'checkbox.label', property: 'color', selector: '.wd-checkbox__label-text--color' },
  'label-font-size': {
    token: 'checkbox-label-font-size',
    consumer: 'checkbox.label',
    property: 'font-size',
    selector: '.wd-checkbox__label-text--font-size'
  },
  'label-line-height': {
    token: 'checkbox-label-line-height',
    consumer: 'checkbox.label',
    property: 'line-height',
    selector: '.wd-checkbox__label-text--line-height'
  },
  'label-margin-left': {
    token: 'checkbox-label-margin',
    consumer: 'checkbox.label-gap',
    property: 'margin-left',
    selector: '.wd-checkbox__label--margin-left'
  },
  'label-margin-right': {
    token: 'checkbox-label-margin',
    consumer: 'checkbox.label-gap',
    property: 'margin-right',
    selector: '.wd-checkbox__label--margin-right'
  },
  'opacity-disabled': { token: 'checkbox-opacity-disabled', consumer: 'checkbox.root', property: 'opacity', selector: '.wd-checkbox--disabled' },
  'shape-bg': { token: 'checkbox-color-checked', consumer: 'checkbox.shape', property: 'background-color', selector: '.wd-checkbox__shape--bg' },
  'shape-height': { token: 'checkbox-button-shape-size', consumer: 'checkbox.shape', property: 'height', selector: '.wd-checkbox__shape--size' },
  'shape-width': { token: 'checkbox-button-shape-size', consumer: 'checkbox.shape', property: 'width', selector: '.wd-checkbox__shape--size' },
  'unchecked-color': { token: 'checkbox-unchecked-color', consumer: 'checkbox.icon', property: 'color', selector: '.wd-checkbox__icon--unchecked' }
} as const satisfies ThemeRoleMap
