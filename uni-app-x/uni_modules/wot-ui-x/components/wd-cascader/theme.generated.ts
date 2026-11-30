// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const cascaderTheme = {
  bg: { token: 'cascader-bg', consumer: 'cascader.panel', property: 'background-color', selector: '.wd-cascader__panel--bg' },
  'confirm-color': {
    token: 'cascader-confirm-color',
    consumer: 'cascader.confirm-text',
    property: 'color',
    selector: '.wd-cascader__action-confirm--color'
  },
  'confirm-disabled-opacity': {
    token: 'cascader-confirm-opacity-disabled',
    consumer: 'cascader.confirm-text-disabled',
    property: 'opacity',
    selector: '.wd-cascader__action-confirm--opacity-disabled'
  },
  'confirm-font-size': {
    token: 'cascader-confirm-font-size',
    consumer: 'cascader.confirm-text',
    property: 'font-size',
    selector: '.wd-cascader__action-confirm--font-size'
  },
  'confirm-font-weight': {
    token: 'cascader-confirm-font-weight',
    consumer: 'cascader.confirm-text',
    property: 'font-weight',
    selector: '.wd-cascader__action-confirm--font-weight'
  },
  'confirm-line-height': {
    token: 'cascader-confirm-line-height',
    consumer: 'cascader.confirm-text',
    property: 'line-height',
    selector: '.wd-cascader__action-confirm--line-height'
  },
  'list-height-list': { token: 'cascader-list-height', consumer: 'cascader.list', property: 'height', selector: '.wd-cascader__list--height' },
  'list-height-panel': { token: 'cascader-list-height', consumer: 'cascader.panel', property: 'height', selector: '.wd-cascader__panel--height' },
  'list-item-color': {
    token: 'cascader-list-item-color',
    consumer: 'cascader.list-item-label',
    property: 'color',
    selector: '.wd-cascader__list-item-label--color'
  },
  'list-item-color-checked': {
    token: 'cascader-list-item-color-checked',
    consumer: 'cascader.list-item-label-selected',
    property: 'color',
    selector: '.wd-cascader__list-item-label--color-checked'
  },
  'list-item-font-size': {
    token: 'cascader-list-item-font-size',
    consumer: 'cascader.list-item-label',
    property: 'font-size',
    selector: '.wd-cascader__list-item-label--font-size'
  },
  'list-item-font-weight-checked': {
    token: 'cascader-list-item-font-weight-checked',
    consumer: 'cascader.list-item-label-selected',
    property: 'font-weight',
    selector: '.wd-cascader__list-item-label--font-weight-checked'
  },
  'list-item-line-height': {
    token: 'cascader-list-item-line-height',
    consumer: 'cascader.list-item-label',
    property: 'line-height',
    selector: '.wd-cascader__list-item-label--line-height'
  },
  'list-item-opacity-disabled': {
    token: 'cascader-list-item-opacity-disabled',
    consumer: 'cascader.list-item-disabled',
    property: 'opacity',
    selector: '.wd-cascader__list-item--opacity-disabled'
  },
  'list-item-padding': {
    token: 'cascader-list-item-padding',
    consumer: 'cascader.list-item',
    property: 'padding',
    selector: '.wd-cascader__list-item--padding'
  },
  'list-tip-color': {
    token: 'cascader-list-tip-color',
    consumer: 'cascader.list-item-tip',
    property: 'color',
    selector: '.wd-cascader__list-item-tip--color'
  },
  'list-tip-font-size': {
    token: 'cascader-list-tip-font-size',
    consumer: 'cascader.list-item-tip',
    property: 'font-size',
    selector: '.wd-cascader__list-item-tip--font-size'
  },
  'list-tip-line-height': {
    token: 'cascader-list-tip-line-height',
    consumer: 'cascader.list-item-tip',
    property: 'line-height',
    selector: '.wd-cascader__list-item-tip--line-height'
  },
  'list-tip-margin-top': {
    token: 'cascader-list-tip-margin-top',
    consumer: 'cascader.list-item-tip',
    property: 'margin-top',
    selector: '.wd-cascader__list-item-tip--margin-top'
  },
  'loading-height': { token: 'cascader-list-height', consumer: 'cascader.loading', property: 'height', selector: '.wd-cascader__loading--height' },
  'loading-opacity': { token: 'cascader-loading-opacity', consumer: 'cascader.list', property: 'opacity', selector: '.wd-cascader__list--opacity' }
} as const satisfies ThemeRoleMap
