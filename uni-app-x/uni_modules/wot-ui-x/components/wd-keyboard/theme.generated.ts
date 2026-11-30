// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const keyboardTheme = {
  bg: { token: 'keyboard-bg', consumer: 'keyboard.root', property: 'background-color', selector: '.wd-keyboard--bg' },
  'body-padding-left': {
    token: 'keyboard-padding',
    consumer: 'keyboard.body',
    property: 'padding-left',
    selector: '.wd-keyboard__body--padding-left'
  },
  'body-padding-top': { token: 'keyboard-padding', consumer: 'keyboard.body', property: 'padding-top', selector: '.wd-keyboard__body--padding-top' },
  'close-color': { token: 'keyboard-close-color', consumer: 'keyboard.close', property: 'color', selector: '.wd-keyboard__close--color' },
  'close-font-size': {
    token: 'keyboard-close-font-size',
    consumer: 'keyboard.close',
    property: 'font-size',
    selector: '.wd-keyboard__close--font-size'
  },
  'close-opacity-hover': {
    token: 'keyboard-close-opacity-hover',
    consumer: 'keyboard.close',
    property: 'opacity',
    selector: '.wd-keyboard__close--press'
  },
  'close-padding': { token: 'keyboard-close-padding', consumer: 'keyboard.close', property: 'padding', selector: '.wd-keyboard__close--padding' },
  'close-text-color': {
    token: 'keyboard-close-color',
    consumer: 'keyboard.close-text',
    property: 'color',
    selector: '.wd-keyboard__close-text--color'
  },
  'close-text-font-size': {
    token: 'keyboard-close-font-size',
    consumer: 'keyboard.close-text',
    property: 'font-size',
    selector: '.wd-keyboard__close-text--font-size'
  },
  color: { token: 'keyboard-color', consumer: 'keyboard.key-text', property: 'color', selector: '.wd-keyboard__key-text--color' },
  'header-color': { token: 'keyboard-title-color', consumer: 'keyboard.header', property: 'color', selector: '.wd-keyboard__header--color' },
  'header-font-size': {
    token: 'keyboard-title-font-size',
    consumer: 'keyboard.header',
    property: 'font-size',
    selector: '.wd-keyboard__header--font-size'
  },
  'header-height': { token: 'keyboard-header-height', consumer: 'keyboard.header', property: 'height', selector: '.wd-keyboard__header--height' },
  'key-bg': { token: 'keyboard-key-bg', consumer: 'keyboard.key', property: 'background-color', selector: '.wd-keyboard__key--bg' },
  'key-bg-active': {
    token: 'keyboard-key-bg-active',
    consumer: 'keyboard.key',
    property: 'background-color',
    selector: '.wd-keyboard__key--bg-active'
  },
  'key-car-font-size': {
    token: 'keyboard-key-car-font-size',
    consumer: 'keyboard.key',
    property: 'font-size',
    selector: '.wd-keyboard__key--car-font-size'
  },
  'key-car-line-height': {
    token: 'keyboard-key-car-line-height',
    consumer: 'keyboard.key',
    property: 'line-height',
    selector: '.wd-keyboard__key--car-line-height'
  },
  'key-delete-font-size': {
    token: 'keyboard-key-delete-font-size',
    consumer: 'keyboard.key',
    property: 'font-size',
    selector: '.wd-keyboard__key--delete-font-size'
  },
  'key-delete-font-weight': {
    token: 'keyboard-key-delete-font-weight',
    consumer: 'keyboard.key',
    property: 'font-weight',
    selector: '.wd-keyboard__key--delete-font-weight'
  },
  'key-delete-line-height': {
    token: 'keyboard-key-delete-line-height',
    consumer: 'keyboard.key',
    property: 'line-height',
    selector: '.wd-keyboard__key--delete-line-height'
  },
  'key-font-size': { token: 'keyboard-key-font-size', consumer: 'keyboard.key', property: 'font-size', selector: '.wd-keyboard__key--font-size' },
  'key-font-weight': {
    token: 'keyboard-key-font-weight',
    consumer: 'keyboard.key',
    property: 'font-weight',
    selector: '.wd-keyboard__key--font-weight'
  },
  'key-height': { token: 'keyboard-key-height', consumer: 'keyboard.key', property: 'height', selector: '.wd-keyboard__key--height' },
  'key-icon-font-size': {
    token: 'keyboard-key-icon-size',
    consumer: 'keyboard.key-icon',
    property: 'font-size',
    selector: '.wd-keyboard__key-icon--font-size'
  },
  'key-line-height': {
    token: 'keyboard-key-line-height',
    consumer: 'keyboard.key',
    property: 'line-height',
    selector: '.wd-keyboard__key--line-height'
  },
  'key-loading-color': {
    token: 'keyboard-key-primary-color',
    consumer: 'keyboard.key-loading',
    property: 'color',
    selector: '.wd-keyboard__key-loading--color'
  },
  'key-primary-bg': {
    token: 'keyboard-key-primary-bg',
    consumer: 'keyboard.key',
    property: 'background-color',
    selector: '.wd-keyboard__key--primary-bg'
  },
  'key-primary-bg-active': {
    token: 'keyboard-key-primary-bg-active',
    consumer: 'keyboard.key',
    property: 'background-color',
    selector: '.wd-keyboard__key--primary-bg-active'
  },
  'key-radius': { token: 'keyboard-key-radius', consumer: 'keyboard.key', property: 'border-radius', selector: '.wd-keyboard__key--radius' },
  'key-text-car-font-size': {
    token: 'keyboard-key-car-font-size',
    consumer: 'keyboard.key-text',
    property: 'font-size',
    selector: '.wd-keyboard__key-text--car-font-size'
  },
  'key-text-car-line-height': {
    token: 'keyboard-key-car-line-height',
    consumer: 'keyboard.key-text',
    property: 'line-height',
    selector: '.wd-keyboard__key-text--car-line-height'
  },
  'key-text-delete-font-size': {
    token: 'keyboard-key-delete-font-size',
    consumer: 'keyboard.key-text',
    property: 'font-size',
    selector: '.wd-keyboard__key-text--delete-font-size'
  },
  'key-text-delete-font-weight': {
    token: 'keyboard-key-delete-font-weight',
    consumer: 'keyboard.key-text',
    property: 'font-weight',
    selector: '.wd-keyboard__key-text--delete-font-weight'
  },
  'key-text-delete-line-height': {
    token: 'keyboard-key-delete-line-height',
    consumer: 'keyboard.key-text',
    property: 'line-height',
    selector: '.wd-keyboard__key-text--delete-line-height'
  },
  'key-text-font-size': {
    token: 'keyboard-key-font-size',
    consumer: 'keyboard.key-text',
    property: 'font-size',
    selector: '.wd-keyboard__key-text--font-size'
  },
  'key-text-font-weight': {
    token: 'keyboard-key-font-weight',
    consumer: 'keyboard.key-text',
    property: 'font-weight',
    selector: '.wd-keyboard__key-text--font-weight'
  },
  'key-text-line-height': {
    token: 'keyboard-key-line-height',
    consumer: 'keyboard.key-text',
    property: 'line-height',
    selector: '.wd-keyboard__key-text--line-height'
  },
  'key-text-primary-color': {
    token: 'keyboard-key-primary-color',
    consumer: 'keyboard.key-text',
    property: 'color',
    selector: '.wd-keyboard__key-text--primary-color'
  },
  'key-wrapper-padding': {
    token: 'keyboard-key-padding',
    consumer: 'keyboard.key-wrapper',
    property: 'padding',
    selector: '.wd-keyboard__key-wrapper--padding'
  },
  'title-color': { token: 'keyboard-title-color', consumer: 'keyboard.title', property: 'color', selector: '.wd-keyboard__title--color' },
  'title-font-size': {
    token: 'keyboard-title-font-size',
    consumer: 'keyboard.title',
    property: 'font-size',
    selector: '.wd-keyboard__title--font-size'
  }
} as const satisfies ThemeRoleMap
