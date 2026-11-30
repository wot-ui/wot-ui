// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const slideVerifyTheme = {
  'button-bg': { token: 'slide-verify-button-bg', consumer: 'slide-verify.button', property: 'background', selector: '.wd-slide-verify__button--bg' },
  'button-border-color': {
    token: 'slide-verify-button-border-color',
    consumer: 'slide-verify.button',
    property: 'border-color',
    selector: '.wd-slide-verify__button--border-color'
  },
  'button-color': {
    token: 'slide-verify-button-color',
    consumer: 'slide-verify.button-icon',
    property: 'color',
    selector: '.wd-slide-verify__button-icon--color'
  },
  'button-height': {
    token: 'slide-verify-button-size',
    consumer: 'slide-verify.button',
    property: 'height',
    selector: '.wd-slide-verify__button--size'
  },
  'button-radius': {
    token: 'slide-verify-radius',
    consumer: 'slide-verify.button',
    property: 'border-radius',
    selector: '.wd-slide-verify__button--radius'
  },
  'button-shadow': {
    token: 'slide-verify-button-shadow',
    consumer: 'slide-verify.button',
    property: 'box-shadow',
    selector: '.wd-slide-verify__button--shadow'
  },
  'button-success-color': {
    token: 'slide-verify-button-success-color',
    consumer: 'slide-verify.button-icon',
    property: 'color',
    selector: '.wd-slide-verify__button-icon--success-color'
  },
  'button-width': {
    token: 'slide-verify-button-size',
    consumer: 'slide-verify.button',
    property: 'width',
    selector: '.wd-slide-verify__button--size'
  },
  'disabled-opacity': {
    token: 'slide-verify-disabled-opacity',
    consumer: 'slide-verify.root',
    property: 'opacity',
    selector: '.wd-slide-verify--disabled'
  },
  radius: { token: 'slide-verify-radius', consumer: 'slide-verify.root', property: 'border-radius', selector: '.wd-slide-verify--radius' },
  'root-background': { token: 'slide-verify-bg', consumer: 'slide-verify.root', property: 'background', selector: '.wd-slide-verify--bg' },
  'success-size-font-size': {
    token: 'slide-verify-success-icon-size',
    consumer: 'slide-verify.button-icon',
    property: 'font-size',
    selector: '.wd-slide-verify__button-icon--success-size'
  },
  'success-size-height': {
    token: 'slide-verify-success-icon-size',
    consumer: 'slide-verify.button-icon',
    property: 'height',
    selector: '.wd-slide-verify__button-icon--success-size'
  },
  'success-size-width': {
    token: 'slide-verify-success-icon-size',
    consumer: 'slide-verify.button-icon',
    property: 'width',
    selector: '.wd-slide-verify__button-icon--success-size'
  },
  'success-text-color': {
    token: 'slide-verify-success-text-color',
    consumer: 'slide-verify.success-text',
    property: 'color',
    selector: '.wd-slide-verify__track-text-inner--color'
  },
  'text-color': {
    token: 'slide-verify-text-color',
    consumer: 'slide-verify.text',
    property: 'color',
    selector: '.wd-slide-verify__text-inner--color'
  },
  'text-font-size': {
    token: 'slide-verify-text-font-size',
    consumer: 'slide-verify.text',
    property: 'font-size',
    selector: '.wd-slide-verify__text-inner--font-size'
  },
  'text-line-height': {
    token: 'slide-verify-text-line-height',
    consumer: 'slide-verify.text',
    property: 'line-height',
    selector: '.wd-slide-verify__text-inner--line-height'
  },
  'track-bg': { token: 'slide-verify-track-bg', consumer: 'slide-verify.track', property: 'background', selector: '.wd-slide-verify__track--bg' },
  'track-radius': {
    token: 'slide-verify-radius',
    consumer: 'slide-verify.track',
    property: 'border-radius',
    selector: '.wd-slide-verify__track--radius'
  }
} as const satisfies ThemeRoleMap
