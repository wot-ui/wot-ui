// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const radioTheme = {
  'button-bg-checked': {
    token: 'radio-button-checked-bg',
    consumer: 'radio.button',
    property: 'background-color',
    selector: '.wd-radio--button-bg-checked'
  },
  'button-border-checked': {
    token: 'radio-checked-color',
    consumer: 'radio.button',
    property: 'border-color',
    selector: '.wd-radio--button-border-checked'
  },
  'button-border-color': { token: 'radio-button-bg', consumer: 'radio.button', property: 'border-color', selector: '.wd-radio--button-border' },
  'button-border-radius': {
    token: 'radio-button-border-radius',
    consumer: 'radio.button',
    property: 'border-radius',
    selector: '.wd-radio--button-radius'
  },
  'button-border-width': {
    token: 'radio-button-border-width',
    consumer: 'radio.button',
    property: 'border-width',
    selector: '.wd-radio--button-border-width'
  },
  'button-font-size': { token: 'radio-button-font-size', consumer: 'radio.button', property: 'font-size', selector: '.wd-radio--button-font-size' },
  'button-icon-color': { token: 'radio-button-icon-color', consumer: 'radio.icon', property: 'color', selector: '.wd-radio__icon--button-color' },
  'button-icon-font-size': {
    token: 'radio-button-icon-size',
    consumer: 'radio.icon',
    property: 'font-size',
    selector: '.wd-radio__icon--button-size'
  },
  'button-icon-height': { token: 'radio-button-icon-size', consumer: 'radio.icon', property: 'height', selector: '.wd-radio__icon--button-size' },
  'button-icon-left': { token: 'radio-button-icon-left', consumer: 'radio.button-icon', property: 'left', selector: '.wd-radio__icon--button-left' },
  'button-icon-right': {
    token: 'radio-button-icon-right',
    consumer: 'radio.button-icon',
    property: 'right',
    selector: '.wd-radio__icon--button-right'
  },
  'button-icon-top': { token: 'radio-button-icon-top', consumer: 'radio.button-icon', property: 'top', selector: '.wd-radio__icon--button-top' },
  'button-icon-width': { token: 'radio-button-icon-size', consumer: 'radio.icon', property: 'width', selector: '.wd-radio__icon--button-size' },
  'button-margin': { token: 'radio-button-margin', consumer: 'radio.button', property: 'margin', selector: '.wd-radio--button-margin' },
  'button-max-width': { token: 'radio-button-max-width', consumer: 'radio.button', property: 'max-width', selector: '.wd-radio--button-max-width' },
  'button-min-width': { token: 'radio-button-min-width', consumer: 'radio.button', property: 'min-width', selector: '.wd-radio--button-min-width' },
  'button-padding': { token: 'radio-button-padding', consumer: 'radio.label-gap', property: 'padding', selector: '.wd-radio__label--button-padding' },
  'button-shape-border-radius': {
    token: 'radio-button-shape-border-radius',
    consumer: 'radio.shape',
    property: 'border-radius',
    selector: '.wd-radio__shape--radius'
  },
  'button-shape-height': { token: 'radio-button-shape-size', consumer: 'radio.shape', property: 'height', selector: '.wd-radio__shape--size' },
  'button-shape-left': { token: 'radio-button-shape-left', consumer: 'radio.shape', property: 'left', selector: '.wd-radio__shape--left' },
  'button-shape-right': { token: 'radio-button-shape-right', consumer: 'radio.shape', property: 'right', selector: '.wd-radio__shape--right' },
  'button-shape-top': { token: 'radio-button-shape-top', consumer: 'radio.shape', property: 'top', selector: '.wd-radio__shape--top' },
  'button-shape-width': { token: 'radio-button-shape-size', consumer: 'radio.shape', property: 'width', selector: '.wd-radio__shape--size' },
  disabled: { token: 'radio-disabled', consumer: 'radio.root', property: 'opacity', selector: '.wd-radio--disabled' },
  'horizontal-margin': { token: 'radio-horizontal-margin', consumer: 'radio.member', property: 'margin', selector: '.wd-radio--member-margin' },
  'icon-checked': { token: 'radio-checked-color', consumer: 'radio.icon', property: 'color', selector: '.wd-radio__icon--checked' },
  'icon-font-size': { token: 'radio-icon-size', consumer: 'radio.icon', property: 'font-size', selector: '.wd-radio__icon--size' },
  'icon-height': { token: 'radio-icon-size', consumer: 'radio.icon', property: 'height', selector: '.wd-radio__icon--size' },
  'icon-width': { token: 'radio-icon-size', consumer: 'radio.icon', property: 'width', selector: '.wd-radio__icon--size' },
  'label-color': { token: 'radio-label-color', consumer: 'radio.label', property: 'color', selector: '.wd-radio__label-text--color' },
  'label-font-size': { token: 'radio-label-font-size', consumer: 'radio.label', property: 'font-size', selector: '.wd-radio__label-text--font-size' },
  'label-line-height': {
    token: 'radio-label-line-height',
    consumer: 'radio.label',
    property: 'line-height',
    selector: '.wd-radio__label-text--line-height'
  },
  'label-margin-left': {
    token: 'radio-label-margin',
    consumer: 'radio.label-gap',
    property: 'margin-left',
    selector: '.wd-radio__label--margin-left'
  },
  'label-margin-right': {
    token: 'radio-label-margin',
    consumer: 'radio.label-gap',
    property: 'margin-right',
    selector: '.wd-radio__label--margin-right'
  },
  'shape-bg': { token: 'radio-checked-color', consumer: 'radio.shape', property: 'background-color', selector: '.wd-radio__shape--bg' },
  'unchecked-color': { token: 'radio-unchecked-color', consumer: 'radio.icon', property: 'color', selector: '.wd-radio__icon--unchecked' }
} as const satisfies ThemeRoleMap
