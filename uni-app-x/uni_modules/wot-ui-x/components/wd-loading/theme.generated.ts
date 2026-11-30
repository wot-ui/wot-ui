// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const loadingTheme = {
  'bar-background': { token: 'loading-color-main', consumer: 'loading.spinner', property: 'background-color', selector: '.wd-loading__bar--color' },
  'bar-height': { token: 'loading-spinner-dot-height', consumer: 'loading.spinner', property: 'height', selector: '.wd-loading__bar--height' },
  'bar-radius': { token: 'loading-spinner-dot-radius', consumer: 'loading.spinner', property: 'border-radius', selector: '.wd-loading__bar--radius' },
  'bar-width': { token: 'loading-spinner-dot-width', consumer: 'loading.spinner', property: 'width', selector: '.wd-loading__bar--width' },
  'dot-background': { token: 'loading-color-main', consumer: 'loading.dot', property: 'background-color', selector: '.wd-loading__dot--color' },
  'dot-delay': {
    token: 'loading-spinner-animation-duration',
    consumer: 'loading.dot-duration',
    property: 'animation-delay',
    selector: '.wd-loading__dot-duration-probe'
  },
  'dot-duration': {
    token: 'loading-spinner-animation-duration',
    consumer: 'loading.dot-duration',
    property: 'animation-duration',
    selector: '.wd-loading__dot-duration-probe'
  },
  'dot-height': { token: 'loading-spinner-dots-dot-size', consumer: 'loading.dot', property: 'height', selector: '.wd-loading__dot--size' },
  'dot-radius': {
    token: 'loading-spinner-dots-dot-radius',
    consumer: 'loading.dot',
    property: 'border-radius',
    selector: '.wd-loading__dot--radius'
  },
  'dot-width': { token: 'loading-spinner-dots-dot-size', consumer: 'loading.dot', property: 'width', selector: '.wd-loading__dot--size' },
  'spinner-duration': {
    token: 'loading-spinner-animation-duration',
    consumer: 'loading.spinner',
    property: 'animation-duration',
    selector: '.wd-loading__spinner-duration-probe'
  },
  'spinner-height': { token: 'loading-size', consumer: 'loading.root', property: 'height', selector: '.wd-loading__spinner--size' },
  'spinner-padding': { token: 'loading-spinner-padding', consumer: 'loading.root', property: 'padding', selector: '.wd-loading__spinner--padding' },
  'spinner-width': { token: 'loading-size', consumer: 'loading.root', property: 'width', selector: '.wd-loading__spinner--size' },
  'text-color': { token: 'loading-color-main', consumer: 'loading.text', property: 'color', selector: '.wd-loading__text--color' },
  'text-font-size': { token: 'loading-text-font-size', consumer: 'loading.text', property: 'font-size', selector: '.wd-loading__text--font-size' },
  'text-line-height': {
    token: 'loading-text-line-height',
    consumer: 'loading.text',
    property: 'line-height',
    selector: '.wd-loading__text--line-height'
  },
  'text-spacing-left': {
    token: 'loading-text-spacing',
    consumer: 'loading.text',
    property: 'margin-left',
    selector: '.wd-loading__text--spacing-left'
  },
  'text-spacing-top': { token: 'loading-text-spacing', consumer: 'loading.text', property: 'margin-top', selector: '.wd-loading__text--spacing-top' },
  'wave-background': {
    token: 'loading-color-main',
    consumer: 'loading.wave',
    property: 'background-color',
    selector: '.wd-loading__wave-bar--color'
  },
  'wave-duration': {
    token: 'loading-wave-animation-duration',
    consumer: 'loading.wave',
    property: 'animation-duration',
    selector: '.wd-loading__wave-duration-probe'
  },
  'wave-gap': { token: 'loading-wave-gap', consumer: 'loading.wave', property: 'margin-left', selector: '.wd-loading__wave-bar--gap' },
  'wave-height': { token: 'loading-wave-bar-height', consumer: 'loading.wave', property: 'height', selector: '.wd-loading__wave-bar--height' },
  'wave-radius': { token: 'loading-wave-bar-radius', consumer: 'loading.wave', property: 'border-radius', selector: '.wd-loading__wave-bar--radius' },
  'wave-width': { token: 'loading-wave-bar-width', consumer: 'loading.wave', property: 'width', selector: '.wd-loading__wave-bar--width' }
} as const satisfies ThemeRoleMap
