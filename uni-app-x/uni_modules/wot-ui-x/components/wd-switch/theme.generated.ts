// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const switchTheme = {
  'color-action-bg': { token: 'switch-color-action-bg', consumer: 'switch.action', property: 'background-color', selector: '.wd-switch__action--bg' },
  'color-action-icon': {
    token: 'switch-color-action-icon',
    consumer: 'switch.action-icon',
    property: 'color',
    selector: '.wd-switch__action-icon--color'
  },
  'color-active-bg': {
    token: 'switch-color-active-bg',
    consumer: 'switch.inner',
    property: 'background-color',
    selector: '.wd-switch__inner--active-bg'
  },
  'color-active-icon': {
    token: 'switch-color-active-icon',
    consumer: 'switch.content-icon',
    property: 'color',
    selector: '.wd-switch__inner-icon--active'
  },
  'color-inactive-bg': {
    token: 'switch-color-inactive-bg',
    consumer: 'switch.inner',
    property: 'background-color',
    selector: '.wd-switch__inner--inactive-bg'
  },
  'color-inactive-icon': {
    token: 'switch-color-inactive-icon',
    consumer: 'switch.content-icon',
    property: 'color',
    selector: '.wd-switch__inner-icon--inactive'
  },
  'color-inner-active-text': {
    token: 'switch-color-inner-active-text',
    consumer: 'switch.text',
    property: 'color',
    selector: '.wd-switch__inner-text--active'
  },
  'color-inner-inactive-text': {
    token: 'switch-color-inner-inactive-text',
    consumer: 'switch.text',
    property: 'color',
    selector: '.wd-switch__inner-text--inactive'
  },
  disabled: { token: 'switch-disabled', consumer: 'switch.root', property: 'opacity', selector: '.wd-switch--disabled' },
  'inner-font-size': {
    token: 'switch-inner-font-size',
    consumer: 'switch.text',
    property: 'font-size',
    selector: '.wd-switch__inner-text--font-size'
  },
  radius: { token: 'switch-radius', consumer: 'switch.inner', property: 'border-radius', selector: '.wd-switch__inner--square' },
  'radius-action': { token: 'switch-radius-action', consumer: 'switch.action', property: 'border-radius', selector: '.wd-switch__action--square' },
  'radius-action-full': { token: 'switch-radius-action-full', consumer: 'switch.action', property: 'border-radius', selector: '.wd-switch__action' },
  'radius-full': { token: 'switch-radius-full', consumer: 'switch.inner', property: 'border-radius', selector: '.wd-switch__inner' },
  'spacing-content-icon-left': {
    token: 'switch-spacing',
    consumer: 'switch.content-icon',
    property: 'margin-left',
    selector: '.wd-switch__inner-icon--margin-left'
  },
  'spacing-content-icon-right': {
    token: 'switch-spacing',
    consumer: 'switch.content-icon',
    property: 'margin-right',
    selector: '.wd-switch__inner-icon--margin-right'
  },
  'spacing-text-left': { token: 'switch-spacing', consumer: 'switch.text', property: 'margin-left', selector: '.wd-switch__inner-text--margin-left' },
  'spacing-text-right': {
    token: 'switch-spacing',
    consumer: 'switch.text',
    property: 'margin-right',
    selector: '.wd-switch__inner-text--margin-right'
  },
  'transition-duration-action': {
    token: 'switch-transition-duration',
    consumer: 'switch.action',
    property: 'transition-duration',
    selector: '.wd-switch__action-duration-probe'
  },
  'transition-duration-inner': {
    token: 'switch-transition-duration',
    consumer: 'switch.inner',
    property: 'transition',
    selector: '.wd-switch__inner-duration-probe'
  }
} as const satisfies ThemeRoleMap
