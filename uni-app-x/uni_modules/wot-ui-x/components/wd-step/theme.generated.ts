// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const stepTheme = {
  'circle-bg': { token: 'step-circle-bg', consumer: 'step.circle', property: 'background-color', selector: '.wd-step__circle--bg' },
  'circle-icon-size': {
    token: 'step-circle-icon-size',
    consumer: 'step.circle-icon',
    property: 'font-size',
    selector: '.wd-step__icon-probe--circle-size'
  },
  'circle-process-border-color': {
    token: 'step-process-bg',
    consumer: 'step.circle',
    property: 'border-color',
    selector: '.wd-step__circle--finished'
  },
  'circle-radius': { token: 'step-circle-border-radius', consumer: 'step.circle', property: 'border-radius', selector: '.wd-step__circle' },
  'circle-text-color': { token: 'step-circle-text-color', consumer: 'step.circle-text', property: 'color', selector: '.wd-step__circle-text' },
  'circle-text-error-color': { token: 'step-error-color', consumer: 'step.circle-text', property: 'color', selector: '.wd-step__circle-text--error' },
  'circle-text-finished-color': {
    token: 'step-circle-text-finished-color',
    consumer: 'step.circle-text',
    property: 'color',
    selector: '.wd-step__circle-text--finished'
  },
  'circle-text-font-size': {
    token: 'step-circle-text-font-size',
    consumer: 'step.circle-text',
    property: 'font-size',
    selector: '.wd-step__circle-text'
  },
  'circle-text-font-weight': {
    token: 'step-circle-text-font-weight',
    consumer: 'step.circle-text',
    property: 'font-weight',
    selector: '.wd-step__circle-text'
  },
  'circle-text-line-height': {
    token: 'step-circle-text-line-height',
    consumer: 'step.circle-text',
    property: 'line-height',
    selector: '.wd-step__circle-text'
  },
  'circle-text-process-color': {
    token: 'step-circle-text-process-color',
    consumer: 'step.circle-text',
    property: 'color',
    selector: '.wd-step__circle-text--process'
  },
  'circle-text-wait-color': {
    token: 'step-circle-text-color',
    consumer: 'step.circle-text',
    property: 'color',
    selector: '.wd-step__circle-text--wait'
  },
  'content-margin-top': {
    token: 'step-content-margin-top',
    consumer: 'step.content',
    property: 'margin-top',
    selector: '.wd-step__content--horizontal'
  },
  'description-color': { token: 'step-description-color', consumer: 'step.description', property: 'color', selector: '.wd-step__description' },
  'description-font-size': {
    token: 'step-description-font-size',
    consumer: 'step.description',
    property: 'font-size',
    selector: '.wd-step__description'
  },
  'description-font-weight': {
    token: 'step-description-font-weight',
    consumer: 'step.description',
    property: 'font-weight',
    selector: '.wd-step__description'
  },
  'description-line-height': {
    token: 'step-description-line-height',
    consumer: 'step.description',
    property: 'line-height',
    selector: '.wd-step__description'
  },
  'description-margin-top': {
    token: 'step-description-margin-top',
    consumer: 'step.description',
    property: 'margin-top',
    selector: '.wd-step__description'
  },
  'description-padding': { token: 'step-description-padding', consumer: 'step.description', property: 'padding', selector: '.wd-step__description' },
  'dot-error-bg': { token: 'step-dot-error-bg', consumer: 'step.dot', property: 'background-color', selector: '.wd-step__dot--error' },
  'dot-finished-bg': { token: 'step-dot-finished-bg', consumer: 'step.dot', property: 'background-color', selector: '.wd-step__dot--finished' },
  'dot-finished-border-color': {
    token: 'step-dot-finished-border-color',
    consumer: 'step.dot',
    property: 'border-color',
    selector: '.wd-step__dot--finished'
  },
  'dot-process-bg': { token: 'step-dot-process-bg', consumer: 'step.dot', property: 'background-color', selector: '.wd-step__dot--process' },
  'dot-process-border-color': {
    token: 'step-dot-process-border-color',
    consumer: 'step.dot',
    property: 'border-color',
    selector: '.wd-step__dot--process'
  },
  'dot-radius': { token: 'step-circle-border-radius', consumer: 'step.dot', property: 'border-radius', selector: '.wd-step__dot' },
  'dot-wait-bg': { token: 'step-dot-wait-bg', consumer: 'step.dot', property: 'background-color', selector: '.wd-step__dot--wait' },
  'error-bg': { token: 'step-error-bg', consumer: 'step.circle', property: 'background-color', selector: '.wd-step__circle--error' },
  'finished-bg': { token: 'step-finished-bg', consumer: 'step.circle', property: 'background-color', selector: '.wd-step__circle--finished' },
  'header-vertical-dot-top': {
    token: 'step-vertical-header-dot-top',
    consumer: 'step.header',
    property: 'top',
    selector: '.wd-step__header--vertical-dot'
  },
  'icon-color': { token: 'step-icon-color', consumer: 'step.icon', property: 'color', selector: '.wd-step__icon-probe--wait' },
  'icon-color-active': { token: 'step-icon-color-active', consumer: 'step.icon', property: 'color', selector: '.wd-step__icon-probe--active' },
  'icon-error-color': { token: 'step-icon-error-color', consumer: 'step.icon', property: 'color', selector: '.wd-step__icon-probe--error' },
  'icon-size': { token: 'step-icon-size', consumer: 'step.icon', property: 'font-size', selector: '.wd-step__icon-probe--custom-size' },
  'line-active-color': { token: 'step-line-active-color', consumer: 'step.line', property: 'background-color', selector: '.wd-step__line--active' },
  'line-color': { token: 'step-line-color', consumer: 'step.line', property: 'background-color', selector: '.wd-step__line' },
  'title-color': { token: 'step-title-color', consumer: 'step.title', property: 'color', selector: '.wd-step__title' },
  'title-error-color': { token: 'step-title-error-color', consumer: 'step.title', property: 'color', selector: '.wd-step__title--error' },
  'title-finished-color': { token: 'step-title-color', consumer: 'step.title', property: 'color', selector: '.wd-step__title--finished' },
  'title-font-size': { token: 'step-title-font-size', consumer: 'step.title', property: 'font-size', selector: '.wd-step__title' },
  'title-font-weight': { token: 'step-title-font-weight', consumer: 'step.title', property: 'font-weight', selector: '.wd-step__title' },
  'title-line-height': { token: 'step-title-line-height', consumer: 'step.title', property: 'line-height', selector: '.wd-step__title' },
  'title-process-color': { token: 'step-title-color-active', consumer: 'step.title', property: 'color', selector: '.wd-step__title--process' },
  'title-wait-color': { token: 'step-title-color', consumer: 'step.title', property: 'color', selector: '.wd-step__title--wait' },
  'vertical-content-margin-left': {
    token: 'step-vertical-content-margin-left',
    consumer: 'step.content',
    property: 'margin-left',
    selector: '.wd-step__content--vertical'
  },
  'vertical-content-padding-bottom': {
    token: 'step-vertical-content-padding-bottom',
    consumer: 'step.content',
    property: 'padding-bottom',
    selector: '.wd-step__content--vertical'
  }
} as const satisfies ThemeRoleMap
