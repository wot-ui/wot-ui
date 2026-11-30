// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tagTheme = {
  'add-icon-spacing': { token: 'tag-icon-spacing', consumer: 'tag.main', property: 'margin-right', selector: '.wd-tag__add-icon--icon-spacing' },
  color: { token: 'tag-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--color' },
  'cyan-bg': { token: 'tag-cyan-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--cyan-bg' },
  'cyan-border-color': { token: 'tag-cyan-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--cyan-color' },
  'cyan-light-bg': { token: 'tag-cyan-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--cyan-light-bg' },
  'cyan-text-color': { token: 'tag-cyan-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--cyan-color' },
  'danger-bg': { token: 'tag-danger-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--danger-bg' },
  'danger-border-color': { token: 'tag-danger-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--danger-color' },
  'danger-light-bg': { token: 'tag-danger-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--danger-light-bg' },
  'danger-text-color': { token: 'tag-danger-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--danger-color' },
  'default-font-size': { token: 'tag-default-font-size', consumer: 'tag.text', property: 'font-size', selector: '.wd-tag__text--default-font-size' },
  'default-icon-size': { token: 'tag-default-icon-size', consumer: 'tag.icon', property: 'font-size', selector: '.wd-tag__icon-probe--default' },
  'default-line-height': {
    token: 'tag-default-line-height',
    consumer: 'tag.text',
    property: 'line-height',
    selector: '.wd-tag__text--default-line-height'
  },
  'default-padding': { token: 'tag-default-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--default-padding' },
  'default-round-padding': {
    token: 'tag-default-round-padding',
    consumer: 'tag.main',
    property: 'padding',
    selector: '.wd-tag--default-round-padding'
  },
  'extra-large-font-size': {
    token: 'tag-extra-large-font-size',
    consumer: 'tag.text',
    property: 'font-size',
    selector: '.wd-tag__text--extra-large-font-size'
  },
  'extra-large-icon-size': {
    token: 'tag-extra-large-icon-size',
    consumer: 'tag.icon',
    property: 'font-size',
    selector: '.wd-tag__icon-probe--extra-large'
  },
  'extra-large-line-height': {
    token: 'tag-extra-large-line-height',
    consumer: 'tag.text',
    property: 'line-height',
    selector: '.wd-tag__text--extra-large-line-height'
  },
  'extra-large-padding': { token: 'tag-extra-large-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--extra-large-padding' },
  'extra-large-round-padding': {
    token: 'tag-extra-large-round-padding',
    consumer: 'tag.main',
    property: 'padding',
    selector: '.wd-tag--extra-large-round-padding'
  },
  'icon-spacing': { token: 'tag-icon-spacing', consumer: 'tag.main', property: 'margin-right', selector: '.wd-tag__icon--icon-spacing' },
  'info-bg': { token: 'tag-info-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--info-bg' },
  'info-border-color': { token: 'tag-info-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--info-color' },
  'info-light-bg': { token: 'tag-info-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--info-light-bg' },
  'info-text-color': { token: 'tag-info-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--info-color' },
  'input-default-font-size': {
    token: 'tag-default-font-size',
    consumer: 'tag.input',
    property: 'font-size',
    selector: '.wd-tag__input--default-font-size'
  },
  'input-default-height': {
    token: 'tag-default-line-height',
    consumer: 'tag.input',
    property: 'height',
    selector: '.wd-tag__input--default-line-height'
  },
  'input-default-line-height': {
    token: 'tag-default-line-height',
    consumer: 'tag.input',
    property: 'line-height',
    selector: '.wd-tag__input--default-line-height'
  },
  'input-extra-large-font-size': {
    token: 'tag-extra-large-font-size',
    consumer: 'tag.input',
    property: 'font-size',
    selector: '.wd-tag__input--extra-large-font-size'
  },
  'input-extra-large-height': {
    token: 'tag-extra-large-line-height',
    consumer: 'tag.input',
    property: 'height',
    selector: '.wd-tag__input--extra-large-line-height'
  },
  'input-extra-large-line-height': {
    token: 'tag-extra-large-line-height',
    consumer: 'tag.input',
    property: 'line-height',
    selector: '.wd-tag__input--extra-large-line-height'
  },
  'input-large-font-size': {
    token: 'tag-large-font-size',
    consumer: 'tag.input',
    property: 'font-size',
    selector: '.wd-tag__input--large-font-size'
  },
  'input-large-height': { token: 'tag-large-line-height', consumer: 'tag.input', property: 'height', selector: '.wd-tag__input--large-line-height' },
  'input-large-line-height': {
    token: 'tag-large-line-height',
    consumer: 'tag.input',
    property: 'line-height',
    selector: '.wd-tag__input--large-line-height'
  },
  'input-medium-font-size': {
    token: 'tag-medium-font-size',
    consumer: 'tag.input',
    property: 'font-size',
    selector: '.wd-tag__input--medium-font-size'
  },
  'input-medium-height': {
    token: 'tag-medium-line-height',
    consumer: 'tag.input',
    property: 'height',
    selector: '.wd-tag__input--medium-line-height'
  },
  'input-medium-line-height': {
    token: 'tag-medium-line-height',
    consumer: 'tag.input',
    property: 'line-height',
    selector: '.wd-tag__input--medium-line-height'
  },
  'input-small-font-size': {
    token: 'tag-small-font-size',
    consumer: 'tag.input',
    property: 'font-size',
    selector: '.wd-tag__input--small-font-size'
  },
  'input-small-height': { token: 'tag-small-line-height', consumer: 'tag.input', property: 'height', selector: '.wd-tag__input--small-line-height' },
  'input-small-line-height': {
    token: 'tag-small-line-height',
    consumer: 'tag.input',
    property: 'line-height',
    selector: '.wd-tag__input--small-line-height'
  },
  'input-width': { token: 'tag-input-width', consumer: 'tag.input', property: 'width', selector: '.wd-tag__input--input-width' },
  'large-font-size': { token: 'tag-large-font-size', consumer: 'tag.text', property: 'font-size', selector: '.wd-tag__text--large-font-size' },
  'large-icon-size': { token: 'tag-large-icon-size', consumer: 'tag.icon', property: 'font-size', selector: '.wd-tag__icon-probe--large' },
  'large-line-height': {
    token: 'tag-large-line-height',
    consumer: 'tag.text',
    property: 'line-height',
    selector: '.wd-tag__text--large-line-height'
  },
  'large-padding': { token: 'tag-large-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--large-padding' },
  'large-round-padding': { token: 'tag-large-round-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--large-round-padding' },
  'lightblue-bg': { token: 'tag-lightblue-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--lightblue-bg' },
  'lightblue-border-color': { token: 'tag-lightblue-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--lightblue-color' },
  'lightblue-light-bg': {
    token: 'tag-lightblue-light-bg',
    consumer: 'tag.main',
    property: 'background-color',
    selector: '.wd-tag--lightblue-light-bg'
  },
  'lightblue-text-color': { token: 'tag-lightblue-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--lightblue-color' },
  'mark-radius': { token: 'tag-mark-radius', consumer: 'tag.main', property: 'border-radius', selector: '.wd-tag--mark-radius' },
  'medium-font-size': { token: 'tag-medium-font-size', consumer: 'tag.text', property: 'font-size', selector: '.wd-tag__text--medium-font-size' },
  'medium-icon-size': { token: 'tag-medium-icon-size', consumer: 'tag.icon', property: 'font-size', selector: '.wd-tag__icon-probe--medium' },
  'medium-line-height': {
    token: 'tag-medium-line-height',
    consumer: 'tag.text',
    property: 'line-height',
    selector: '.wd-tag__text--medium-line-height'
  },
  'medium-padding': { token: 'tag-medium-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--medium-padding' },
  'medium-round-padding': { token: 'tag-medium-round-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--medium-round-padding' },
  'pink-bg': { token: 'tag-pink-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--pink-bg' },
  'pink-border-color': { token: 'tag-pink-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--pink-color' },
  'pink-light-bg': { token: 'tag-pink-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--pink-light-bg' },
  'pink-text-color': { token: 'tag-pink-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--pink-color' },
  'primary-bg': { token: 'tag-primary-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--primary-bg' },
  'primary-border-color': { token: 'tag-primary-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--primary-color' },
  'primary-light-bg': { token: 'tag-primary-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--primary-light-bg' },
  'primary-text-color': { token: 'tag-primary-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--primary-color' },
  'purple-bg': { token: 'tag-purple-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--purple-bg' },
  'purple-border-color': { token: 'tag-purple-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--purple-color' },
  'purple-light-bg': { token: 'tag-purple-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--purple-light-bg' },
  'purple-text-color': { token: 'tag-purple-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--purple-color' },
  radius: { token: 'tag-radius', consumer: 'tag.main', property: 'border-radius', selector: '.wd-tag--radius' },
  'round-radius': { token: 'tag-round-radius', consumer: 'tag.main', property: 'border-radius', selector: '.wd-tag--round-radius' },
  'small-font-size': { token: 'tag-small-font-size', consumer: 'tag.text', property: 'font-size', selector: '.wd-tag__text--small-font-size' },
  'small-icon-size': { token: 'tag-small-icon-size', consumer: 'tag.icon', property: 'font-size', selector: '.wd-tag__icon-probe--small' },
  'small-line-height': {
    token: 'tag-small-line-height',
    consumer: 'tag.text',
    property: 'line-height',
    selector: '.wd-tag__text--small-line-height'
  },
  'small-padding': { token: 'tag-small-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--small-padding' },
  'small-round-padding': { token: 'tag-small-round-padding', consumer: 'tag.main', property: 'padding', selector: '.wd-tag--small-round-padding' },
  'success-bg': { token: 'tag-success-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--success-bg' },
  'success-border-color': { token: 'tag-success-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--success-color' },
  'success-light-bg': { token: 'tag-success-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--success-light-bg' },
  'success-text-color': { token: 'tag-success-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--success-color' },
  'volcano-bg': { token: 'tag-volcano-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--volcano-bg' },
  'volcano-border-color': { token: 'tag-volcano-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--volcano-color' },
  'volcano-light-bg': { token: 'tag-volcano-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--volcano-light-bg' },
  'volcano-text-color': { token: 'tag-volcano-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--volcano-color' },
  'warning-bg': { token: 'tag-warning-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--warning-bg' },
  'warning-border-color': { token: 'tag-warning-color', consumer: 'tag.main', property: 'border-color', selector: '.wd-tag--warning-color' },
  'warning-light-bg': { token: 'tag-warning-light-bg', consumer: 'tag.main', property: 'background-color', selector: '.wd-tag--warning-light-bg' },
  'warning-text-color': { token: 'tag-warning-color', consumer: 'tag.main', property: 'color', selector: '.wd-tag__text--warning-color' }
} as const satisfies ThemeRoleMap
