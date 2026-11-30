// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const inputNumberTheme = {
  'action-bg': {
    token: 'input-number-action-bg',
    consumer: 'input-number.action',
    property: 'background-color',
    selector: '.wd-input-number__action--bg'
  },
  'action-border': {
    token: 'input-number-border-color',
    consumer: 'input-number.action',
    property: 'border-color',
    selector: '.wd-input-number__action--border'
  },
  'action-opacity': {
    token: 'input-number-disabled-opacity',
    consumer: 'input-number.action',
    property: 'opacity',
    selector: '.wd-input-number__action--opacity'
  },
  'action-primary-bg': {
    token: 'input-number-action-primary-bg',
    consumer: 'input-number.action',
    property: 'background-color',
    selector: '.wd-input-number__action--primary-bg'
  },
  'divider-bg': {
    token: 'input-number-action-divider-bg',
    consumer: 'input-number.divider',
    property: 'background-color',
    selector: '.wd-input-number__action-divider--bg'
  },
  'divider-split-bg': {
    token: 'input-number-action-divider-split-bg',
    consumer: 'input-number.divider',
    property: 'background-color',
    selector: '.wd-input-number__action-divider--split-bg'
  },
  'divider-width': {
    token: 'input-number-action-divider-width',
    consumer: 'input-number.divider',
    property: 'width',
    selector: '.wd-input-number__action-divider--width'
  },
  'inner-bg': {
    token: 'input-number-input-bg',
    consumer: 'input-number.inner',
    property: 'background-color',
    selector: '.wd-input-number__inner--bg'
  },
  'inner-border': {
    token: 'input-number-border-color',
    consumer: 'input-number.inner',
    property: 'border-color',
    selector: '.wd-input-number__inner--border'
  },
  'inner-height': {
    token: 'input-number-input-height',
    consumer: 'input-number.inner',
    property: 'height',
    selector: '.wd-input-number__inner--height'
  },
  'inner-padding': {
    token: 'input-number-input-padding',
    consumer: 'input-number.inner',
    property: 'padding',
    selector: '.wd-input-number__inner--padding'
  },
  'input-color': { token: 'input-number-input-color', consumer: 'input-number.input', property: 'color', selector: '.wd-input-number__input--color' },
  'input-font-size': {
    token: 'input-number-font-size',
    consumer: 'input-number.input',
    property: 'font-size',
    selector: '.wd-input-number__input--font-size'
  },
  'input-width': { token: 'input-number-input-width', consumer: 'input-number.input', property: 'width', selector: '.wd-input-number__input--width' },
  'line-h-color': {
    token: 'input-number-action-color',
    consumer: 'input-number.action-line',
    property: 'background-color',
    selector: '.wd-input-number__line-h--color'
  },
  'line-h-disabled': {
    token: 'input-number-action-disabled-color',
    consumer: 'input-number.action-line',
    property: 'background-color',
    selector: '.wd-input-number__line-h--disabled'
  },
  'line-h-primary': {
    token: 'input-number-action-primary-color',
    consumer: 'input-number.action-line',
    property: 'background-color',
    selector: '.wd-input-number__line-h--primary'
  },
  'line-h-primary-sub': {
    token: 'input-number-action-primary-sub-color',
    consumer: 'input-number.action-line',
    property: 'background-color',
    selector: '.wd-input-number__line-h--primary-sub'
  },
  'line-v-color': {
    token: 'input-number-action-color',
    consumer: 'input-number.action-line',
    property: 'background-color',
    selector: '.wd-input-number__line-v--color'
  },
  'line-v-disabled': {
    token: 'input-number-action-disabled-color',
    consumer: 'input-number.action-line',
    property: 'background-color',
    selector: '.wd-input-number__line-v--disabled'
  },
  'line-v-primary': {
    token: 'input-number-action-primary-color',
    consumer: 'input-number.action-line',
    property: 'background-color',
    selector: '.wd-input-number__line-v--primary'
  },
  'primary-sub-border': {
    token: 'input-number-action-primary-sub-color',
    consumer: 'input-number.action',
    property: 'border-color',
    selector: '.wd-input-number__action--primary-sub-border'
  },
  'radius-add-bottom-right': {
    token: 'input-number-action-border-radius',
    consumer: 'input-number.action',
    property: 'border-bottom-right-radius',
    selector: '.wd-input-number__action--radius-add'
  },
  'radius-add-top-right': {
    token: 'input-number-action-border-radius',
    consumer: 'input-number.action',
    property: 'border-top-right-radius',
    selector: '.wd-input-number__action--radius-add'
  },
  'radius-full-add-bottom-right': {
    token: 'input-number-action-border-radius-full',
    consumer: 'input-number.action',
    property: 'border-bottom-right-radius',
    selector: '.wd-input-number__action--radius-full-add'
  },
  'radius-full-add-top-right': {
    token: 'input-number-action-border-radius-full',
    consumer: 'input-number.action',
    property: 'border-top-right-radius',
    selector: '.wd-input-number__action--radius-full-add'
  },
  'radius-full-sub-bottom-left': {
    token: 'input-number-action-border-radius-full',
    consumer: 'input-number.action',
    property: 'border-bottom-left-radius',
    selector: '.wd-input-number__action--radius-full-sub'
  },
  'radius-full-sub-top-left': {
    token: 'input-number-action-border-radius-full',
    consumer: 'input-number.action',
    property: 'border-top-left-radius',
    selector: '.wd-input-number__action--radius-full-sub'
  },
  'radius-sub-bottom-left': {
    token: 'input-number-action-border-radius',
    consumer: 'input-number.action',
    property: 'border-bottom-left-radius',
    selector: '.wd-input-number__action--radius-sub'
  },
  'radius-sub-top-left': {
    token: 'input-number-action-border-radius',
    consumer: 'input-number.action',
    property: 'border-top-left-radius',
    selector: '.wd-input-number__action--radius-sub'
  }
} as const satisfies ThemeRoleMap
