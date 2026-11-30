// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const passwordInputTheme = {
  'border-color': {
    token: 'password-input-border-color',
    consumer: 'password-input.item',
    property: 'border-color',
    selector: '.wd-password-input__item--border'
  },
  'border-right-width': {
    token: 'password-input-border-width',
    consumer: 'password-input.item',
    property: 'border-right-width',
    selector: '.wd-password-input__item--border-right'
  },
  'border-width': {
    token: 'password-input-border-width',
    consumer: 'password-input.item',
    property: 'border-width',
    selector: '.wd-password-input__item--border'
  },
  'cursor-color': {
    token: 'password-input-cursor-color',
    consumer: 'password-input.cursor',
    property: 'background-color',
    selector: '.wd-password-input__cursor--color'
  },
  'cursor-duration': {
    token: 'password-input-cursor-duration',
    consumer: 'password-input.cursor',
    property: 'animation-duration',
    selector: '.wd-password-input__cursor--duration'
  },
  'cursor-height': {
    token: 'password-input-cursor-height',
    consumer: 'password-input.cursor',
    property: 'height',
    selector: '.wd-password-input__cursor--height'
  },
  'cursor-width': {
    token: 'password-input-cursor-width',
    consumer: 'password-input.cursor',
    property: 'width',
    selector: '.wd-password-input__cursor--width'
  },
  'dot-color': {
    token: 'password-input-dot-color',
    consumer: 'password-input.dot',
    property: 'background-color',
    selector: '.wd-password-input__mask--color'
  },
  'dot-height': { token: 'password-input-dot-size', consumer: 'password-input.dot', property: 'height', selector: '.wd-password-input__mask--size' },
  'dot-radius': {
    token: 'password-input-dot-radius',
    consumer: 'password-input.dot',
    property: 'border-radius',
    selector: '.wd-password-input__mask--radius'
  },
  'dot-width': { token: 'password-input-dot-size', consumer: 'password-input.dot', property: 'width', selector: '.wd-password-input__mask--size' },
  'error-info-color': {
    token: 'password-input-error-info-color',
    consumer: 'password-input.info',
    property: 'color',
    selector: '.wd-password-input__info--error'
  },
  'error-info-text-color': {
    token: 'password-input-error-info-color',
    consumer: 'password-input.info',
    property: 'color',
    selector: '.wd-password-input__info-text--error'
  },
  'font-size': {
    token: 'password-input-font-size',
    consumer: 'password-input.text',
    property: 'font-size',
    selector: '.wd-password-input__text--font-size'
  },
  height: {
    token: 'password-input-height',
    consumer: 'password-input.security',
    property: 'height',
    selector: '.wd-password-input__security--height'
  },
  'info-color': {
    token: 'password-input-info-color',
    consumer: 'password-input.info',
    property: 'color',
    selector: '.wd-password-input__info--color'
  },
  'info-font-size': {
    token: 'password-input-info-font-size',
    consumer: 'password-input.info',
    property: 'font-size',
    selector: '.wd-password-input__info--font-size'
  },
  'info-margin-top': {
    token: 'password-input-margin',
    consumer: 'password-input.info',
    property: 'margin-top',
    selector: '.wd-password-input__info--margin-top'
  },
  'info-text-color': {
    token: 'password-input-info-color',
    consumer: 'password-input.info',
    property: 'color',
    selector: '.wd-password-input__info-text--color'
  },
  'info-text-font-size': {
    token: 'password-input-info-font-size',
    consumer: 'password-input.info',
    property: 'font-size',
    selector: '.wd-password-input__info-text--font-size'
  },
  'item-background': {
    token: 'password-input-bg',
    consumer: 'password-input.root',
    property: 'background-color',
    selector: '.wd-password-input__item--bg'
  },
  'line-height': {
    token: 'password-input-line-height',
    consumer: 'password-input.text',
    property: 'line-height',
    selector: '.wd-password-input__text--line-height'
  },
  'padding-left': { token: 'password-input-margin', consumer: 'password-input.root', property: 'padding-left', selector: '.wd-password-input' },
  'padding-right': { token: 'password-input-margin', consumer: 'password-input.root', property: 'padding-right', selector: '.wd-password-input' },
  'radius-bottom-left': {
    token: 'password-input-radius',
    consumer: 'password-input.item',
    property: 'border-bottom-left-radius',
    selector: '.wd-password-input__item--radius-bottom-left'
  },
  'radius-bottom-right': {
    token: 'password-input-radius',
    consumer: 'password-input.item',
    property: 'border-bottom-right-radius',
    selector: '.wd-password-input__item--radius-bottom-right'
  },
  'radius-top-left': {
    token: 'password-input-radius',
    consumer: 'password-input.item',
    property: 'border-top-left-radius',
    selector: '.wd-password-input__item--radius-top-left'
  },
  'radius-top-right': {
    token: 'password-input-radius',
    consumer: 'password-input.item',
    property: 'border-top-right-radius',
    selector: '.wd-password-input__item--radius-top-right'
  },
  'text-color': {
    token: 'password-input-text-color',
    consumer: 'password-input.text',
    property: 'color',
    selector: '.wd-password-input__text--color'
  }
} as const satisfies ThemeRoleMap
