// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const cellTheme = {
  'arrow-color': { token: 'cell-arrow-color', consumer: 'cell.arrow', property: 'color', selector: '.wd-cell__arrow-probe' },
  'arrow-margin-left': { token: 'cell-arrow-margin-left', consumer: 'cell.arrow', property: 'margin-left', selector: '.wd-cell__arrow' },
  'arrow-size': { token: 'cell-arrow-size', consumer: 'cell.arrow', property: 'font-size', selector: '.wd-cell__arrow-size-probe' },
  bg: { token: 'cell-bg', consumer: 'cell.root', property: 'background-color', selector: '.wd-cell--bg' },
  'bg-active': { token: 'cell-bg-active', consumer: 'cell.root', property: 'background-color', selector: '.wd-cell--bg-active' },
  'border-color': { token: 'cell-border-color', consumer: 'cell.border', property: 'background-color', selector: '.wd-cell__border' },
  'border-left': { token: 'cell-border-margin-horizontal', consumer: 'cell.border', property: 'left', selector: '.wd-cell__border' },
  'border-right': { token: 'cell-border-margin-horizontal', consumer: 'cell.border', property: 'right', selector: '.wd-cell__border' },
  'icon-color': { token: 'cell-icon-color', consumer: 'cell.icon', property: 'color', selector: '.wd-cell__icon-probe' },
  'icon-size': { token: 'cell-icon-size', consumer: 'cell.icon', property: 'font-size', selector: '.wd-cell__icon-size-probe' },
  'icon-spacing-right': { token: 'cell-icon-spacing-right', consumer: 'cell.icon', property: 'margin-right', selector: '.wd-cell__prefix' },
  'label-color': { token: 'cell-label-color', consumer: 'cell.label', property: 'color', selector: '.wd-cell__label' },
  'label-font-size': { token: 'cell-label-font-size', consumer: 'cell.label', property: 'font-size', selector: '.wd-cell__label' },
  'label-font-size-large': { token: 'cell-label-font-size-large', consumer: 'cell.label', property: 'font-size', selector: '.wd-cell__label--large' },
  'label-line-height': { token: 'cell-label-line-height', consumer: 'cell.label', property: 'line-height', selector: '.wd-cell__label' },
  'label-line-height-large': {
    token: 'cell-label-line-height-large',
    consumer: 'cell.label',
    property: 'line-height',
    selector: '.wd-cell__label--large'
  },
  'label-margin-top': { token: 'cell-label-margin-top', consumer: 'cell.label', property: 'margin-top', selector: '.wd-cell__label' },
  padding: { token: 'cell-padding', consumer: 'cell.root', property: 'padding', selector: '.wd-cell' },
  'padding-large': { token: 'cell-padding-large', consumer: 'cell.root', property: 'padding', selector: '.wd-cell--padding-large' },
  'placeholder-color': { token: 'cell-placeholder-color', consumer: 'cell.value', property: 'color', selector: '.wd-cell__value-text--placeholder' },
  'placeholder-font-size': {
    token: 'cell-placeholder-font-size',
    consumer: 'cell.value',
    property: 'font-size',
    selector: '.wd-cell__value-text--placeholder'
  },
  'placeholder-line-height': {
    token: 'cell-placeholder-line-height',
    consumer: 'cell.value',
    property: 'line-height',
    selector: '.wd-cell__value-text--placeholder'
  },
  'required-color': { token: 'cell-required-color', consumer: 'cell.required', property: 'color', selector: '.wd-cell__required' },
  'required-font-size': { token: 'cell-required-font-size', consumer: 'cell.required', property: 'font-size', selector: '.wd-cell__required' },
  'required-left': { token: 'cell-required-margin', consumer: 'cell.required', property: 'margin-right', selector: '.wd-cell__required--left' },
  'required-line-height': { token: 'cell-required-line-height', consumer: 'cell.required', property: 'line-height', selector: '.wd-cell__required' },
  'required-right': { token: 'cell-required-margin', consumer: 'cell.required', property: 'margin-left', selector: '.wd-cell__required--right' },
  'suffix-margin-left': { token: 'cell-arrow-margin-left', consumer: 'cell.arrow', property: 'margin-left', selector: '.wd-cell__suffix' },
  'title-color': { token: 'cell-title-color', consumer: 'cell.title', property: 'color', selector: '.wd-cell__title-text' },
  'title-font-size': { token: 'cell-title-font-size', consumer: 'cell.title', property: 'font-size', selector: '.wd-cell__title-text' },
  'title-font-size-large': {
    token: 'cell-title-font-size-large',
    consumer: 'cell.title',
    property: 'font-size',
    selector: '.wd-cell__title-text--large'
  },
  'title-line-height': { token: 'cell-title-line-height', consumer: 'cell.title', property: 'line-height', selector: '.wd-cell__title-text' },
  'title-line-height-large': {
    token: 'cell-title-line-height-large',
    consumer: 'cell.title',
    property: 'line-height',
    selector: '.wd-cell__title-text--large'
  },
  'value-color': { token: 'cell-value-color', consumer: 'cell.value', property: 'color', selector: '.wd-cell__value-text' },
  'value-font-size': { token: 'cell-value-font-size', consumer: 'cell.value', property: 'font-size', selector: '.wd-cell__value-text' },
  'value-font-size-large': {
    token: 'cell-value-font-size-large',
    consumer: 'cell.value',
    property: 'font-size',
    selector: '.wd-cell__value-text--large'
  },
  'value-line-height': { token: 'cell-value-line-height', consumer: 'cell.value', property: 'line-height', selector: '.wd-cell__value-text' },
  'value-line-height-large': {
    token: 'cell-value-line-height-large',
    consumer: 'cell.value',
    property: 'line-height',
    selector: '.wd-cell__value-text--large'
  },
  'vertical-padding-top': { token: 'cell-vertical-padding-top', consumer: 'cell.root', property: 'margin-top', selector: '.wd-cell__right--vertical' }
} as const satisfies ThemeRoleMap
