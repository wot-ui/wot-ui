// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const buttonTheme = {
  'appearance-loading-size': {
    token: 'button-loading-size',
    consumer: 'button.loading',
    property: 'width',
    selector: '.wd-button__appearance--loading-size'
  },
  'danger-bg': { token: 'button-danger-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--danger-bg' },
  'danger-bg-active': {
    token: 'button-danger-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--danger-bg-active'
  },
  'danger-color-active-indicator': {
    token: 'button-danger-color-active',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--danger-color-active'
  },
  'danger-color-active-text': {
    token: 'button-danger-color-active',
    consumer: 'button.text',
    property: 'color',
    selector: '.wd-button__text--danger-color-active'
  },
  'danger-color-indicator': {
    token: 'button-danger-color',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--danger-color'
  },
  'danger-color-text': { token: 'button-danger-color', consumer: 'button.text', property: 'color', selector: '.wd-button__text--danger-color' },
  'danger-plain-bg': {
    token: 'button-danger-plain-bg',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--danger-plain-bg'
  },
  'danger-plain-bg-active': {
    token: 'button-danger-plain-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--danger-plain-bg-active'
  },
  'danger-plain-border': {
    token: 'button-danger-plain-border',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--danger-plain-border'
  },
  'danger-plain-border-active': {
    token: 'button-danger-plain-border-active',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--danger-plain-border-active'
  },
  'danger-soft-bg': { token: 'button-danger-soft-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--danger-soft-bg' },
  'danger-soft-bg-active': {
    token: 'button-danger-soft-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--danger-soft-bg-active'
  },
  disabled: { token: 'button-disabled', consumer: 'button.root', property: 'opacity', selector: '.wd-button--disabled' },
  'font-size-large': {
    token: 'button-font-size-large',
    consumer: 'button.text',
    property: 'font-size',
    selector: '.wd-button__text--font-size-large'
  },
  'font-size-medium': {
    token: 'button-font-size-medium',
    consumer: 'button.text',
    property: 'font-size',
    selector: '.wd-button__text--font-size-medium'
  },
  'font-size-mini': { token: 'button-font-size-mini', consumer: 'button.text', property: 'font-size', selector: '.wd-button__text--font-size-mini' },
  'font-size-small': {
    token: 'button-font-size-small',
    consumer: 'button.text',
    property: 'font-size',
    selector: '.wd-button__text--font-size-small'
  },
  'height-large': { token: 'button-height-large', consumer: 'button.root', property: 'height', selector: '.wd-button--height-large' },
  'height-medium': { token: 'button-height-medium', consumer: 'button.root', property: 'height', selector: '.wd-button--height-medium' },
  'height-mini': { token: 'button-height-mini', consumer: 'button.root', property: 'height', selector: '.wd-button--height-mini' },
  'height-small': { token: 'button-height-small', consumer: 'button.root', property: 'height', selector: '.wd-button--height-small' },
  'info-bg': { token: 'button-info-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--info-bg' },
  'info-bg-active': { token: 'button-info-bg-active', consumer: 'button.root', property: 'background-color', selector: '.wd-button--info-bg-active' },
  'info-color-active-indicator': {
    token: 'button-info-color-active',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--info-color-active'
  },
  'info-color-active-text': {
    token: 'button-info-color-active',
    consumer: 'button.text',
    property: 'color',
    selector: '.wd-button__text--info-color-active'
  },
  'info-color-indicator': {
    token: 'button-info-color',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--info-color'
  },
  'info-color-text': { token: 'button-info-color', consumer: 'button.text', property: 'color', selector: '.wd-button__text--info-color' },
  'info-plain-bg': { token: 'button-info-plain-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--info-plain-bg' },
  'info-plain-bg-active': {
    token: 'button-info-plain-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--info-plain-bg-active'
  },
  'info-plain-border': {
    token: 'button-info-plain-border',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--info-plain-border'
  },
  'info-plain-border-active': {
    token: 'button-info-plain-border-active',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--info-plain-border-active'
  },
  'info-soft-bg': { token: 'button-info-soft-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--info-soft-bg' },
  'info-soft-bg-active': {
    token: 'button-info-soft-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--info-soft-bg-active'
  },
  'loading-height': {
    token: 'button-loading-size',
    consumer: 'button.loading',
    property: 'height',
    selector: '.wd-button__loading-native--loading-height'
  },
  'main-color': { token: 'button-main-color', consumer: 'button.indicator', property: 'color', selector: '.wd-button__appearance--main-color' },
  'main-color-text': { token: 'button-main-color', consumer: 'button.text', property: 'color', selector: '.wd-button__text--main-color' },
  'native-loading-size': {
    token: 'button-loading-size',
    consumer: 'button.loading',
    property: 'width',
    selector: '.wd-button__loading-native--loading-size'
  },
  'native-radius-full': {
    token: 'button-radius-full',
    consumer: 'button.native',
    property: 'border-radius',
    selector: '.wd-button__native--radius-full'
  },
  'native-radius-main': {
    token: 'button-radius-main',
    consumer: 'button.native',
    property: 'border-radius',
    selector: '.wd-button__native--radius-main'
  },
  'only-icon-padding-large': {
    token: 'button-only-icon-padding-large',
    consumer: 'button.root',
    property: 'padding',
    selector: '.wd-button--only-icon-padding-large'
  },
  'only-icon-padding-medium': {
    token: 'button-only-icon-padding-medium',
    consumer: 'button.root',
    property: 'padding',
    selector: '.wd-button--only-icon-padding-medium'
  },
  'only-icon-padding-mini': {
    token: 'button-only-icon-padding-mini',
    consumer: 'button.root',
    property: 'padding',
    selector: '.wd-button--only-icon-padding-mini'
  },
  'only-icon-padding-small': {
    token: 'button-only-icon-padding-small',
    consumer: 'button.root',
    property: 'padding',
    selector: '.wd-button--only-icon-padding-small'
  },
  'padding-large': { token: 'button-padding-large', consumer: 'button.root', property: 'padding', selector: '.wd-button--padding-large' },
  'padding-medium': { token: 'button-padding-medium', consumer: 'button.root', property: 'padding', selector: '.wd-button--padding-medium' },
  'padding-mini': { token: 'button-padding-mini', consumer: 'button.root', property: 'padding', selector: '.wd-button--padding-mini' },
  'padding-small': { token: 'button-padding-small', consumer: 'button.root', property: 'padding', selector: '.wd-button--padding-small' },
  'primary-bg': { token: 'button-primary-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--primary-bg' },
  'primary-bg-active': {
    token: 'button-primary-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--primary-bg-active'
  },
  'primary-color-active-indicator': {
    token: 'button-primary-color-active',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--primary-color-active'
  },
  'primary-color-active-text': {
    token: 'button-primary-color-active',
    consumer: 'button.text',
    property: 'color',
    selector: '.wd-button__text--primary-color-active'
  },
  'primary-color-indicator': {
    token: 'button-primary-color',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--primary-color'
  },
  'primary-color-text': { token: 'button-primary-color', consumer: 'button.text', property: 'color', selector: '.wd-button__text--primary-color' },
  'primary-plain-bg': {
    token: 'button-primary-plain-bg',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--primary-plain-bg'
  },
  'primary-plain-bg-active': {
    token: 'button-primary-plain-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--primary-plain-bg-active'
  },
  'primary-plain-border': {
    token: 'button-primary-plain-border',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--primary-plain-border'
  },
  'primary-plain-border-active': {
    token: 'button-primary-plain-border-active',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--primary-plain-border-active'
  },
  'primary-soft-bg': {
    token: 'button-primary-soft-bg',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--primary-soft-bg'
  },
  'primary-soft-bg-active': {
    token: 'button-primary-soft-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--primary-soft-bg-active'
  },
  'radius-full': { token: 'button-radius-full', consumer: 'button.root', property: 'border-radius', selector: '.wd-button--radius-full' },
  'radius-main': { token: 'button-radius-main', consumer: 'button.root', property: 'border-radius', selector: '.wd-button--radius-main' },
  'size-icon-large': {
    token: 'button-size-icon-large',
    consumer: 'button.icon',
    property: 'font-size',
    selector: '.wd-button__appearance--size-icon-large'
  },
  'size-icon-medium': {
    token: 'button-size-icon-medium',
    consumer: 'button.icon',
    property: 'font-size',
    selector: '.wd-button__appearance--size-icon-medium'
  },
  'size-icon-mini': {
    token: 'button-size-icon-mini',
    consumer: 'button.icon',
    property: 'font-size',
    selector: '.wd-button__appearance--size-icon-mini'
  },
  'size-icon-small': {
    token: 'button-size-icon-small',
    consumer: 'button.icon',
    property: 'font-size',
    selector: '.wd-button__appearance--size-icon-small'
  },
  'spacing-large': { token: 'button-spacing-large', consumer: 'button.icon', property: 'margin-right', selector: '.wd-button__icon--spacing-large' },
  'spacing-medium': {
    token: 'button-spacing-medium',
    consumer: 'button.icon',
    property: 'margin-right',
    selector: '.wd-button__icon--spacing-medium'
  },
  'spacing-mini': { token: 'button-spacing-mini', consumer: 'button.icon', property: 'margin-right', selector: '.wd-button__icon--spacing-mini' },
  'spacing-small': { token: 'button-spacing-small', consumer: 'button.icon', property: 'margin-right', selector: '.wd-button__icon--spacing-small' },
  'success-bg': { token: 'button-success-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--success-bg' },
  'success-bg-active': {
    token: 'button-success-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--success-bg-active'
  },
  'success-color-active-indicator': {
    token: 'button-success-color-active',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--success-color-active'
  },
  'success-color-active-text': {
    token: 'button-success-color-active',
    consumer: 'button.text',
    property: 'color',
    selector: '.wd-button__text--success-color-active'
  },
  'success-color-indicator': {
    token: 'button-success-color',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--success-color'
  },
  'success-color-text': { token: 'button-success-color', consumer: 'button.text', property: 'color', selector: '.wd-button__text--success-color' },
  'success-plain-bg': {
    token: 'button-success-plain-bg',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--success-plain-bg'
  },
  'success-plain-bg-active': {
    token: 'button-success-plain-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--success-plain-bg-active'
  },
  'success-plain-border': {
    token: 'button-success-plain-border',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--success-plain-border'
  },
  'success-plain-border-active': {
    token: 'button-success-plain-border-active',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--success-plain-border-active'
  },
  'success-soft-bg': {
    token: 'button-success-soft-bg',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--success-soft-bg'
  },
  'success-soft-bg-active': {
    token: 'button-success-soft-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--success-soft-bg-active'
  },
  'warning-bg': { token: 'button-warning-bg', consumer: 'button.root', property: 'background-color', selector: '.wd-button--warning-bg' },
  'warning-bg-active': {
    token: 'button-warning-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--warning-bg-active'
  },
  'warning-color-active-indicator': {
    token: 'button-warning-color-active',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--warning-color-active'
  },
  'warning-color-active-text': {
    token: 'button-warning-color-active',
    consumer: 'button.text',
    property: 'color',
    selector: '.wd-button__text--warning-color-active'
  },
  'warning-color-indicator': {
    token: 'button-warning-color',
    consumer: 'button.indicator',
    property: 'color',
    selector: '.wd-button__appearance--warning-color'
  },
  'warning-color-text': { token: 'button-warning-color', consumer: 'button.text', property: 'color', selector: '.wd-button__text--warning-color' },
  'warning-plain-bg': {
    token: 'button-warning-plain-bg',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--warning-plain-bg'
  },
  'warning-plain-bg-active': {
    token: 'button-warning-plain-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--warning-plain-bg-active'
  },
  'warning-plain-border': {
    token: 'button-warning-plain-border',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--warning-plain-border'
  },
  'warning-plain-border-active': {
    token: 'button-warning-plain-border-active',
    consumer: 'button.root',
    property: 'border-color',
    selector: '.wd-button--warning-plain-border-active'
  },
  'warning-soft-bg': {
    token: 'button-warning-soft-bg',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--warning-soft-bg'
  },
  'warning-soft-bg-active': {
    token: 'button-warning-soft-bg-active',
    consumer: 'button.root',
    property: 'background-color',
    selector: '.wd-button--warning-soft-bg-active'
  }
} as const satisfies ThemeRoleMap
