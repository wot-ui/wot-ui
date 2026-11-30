// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const segmentedTheme = {
  'border-width': { token: 'segmented-border-width', consumer: 'segmented.root', property: 'border-width', selector: '.wd-segmented--border-width' },
  'divider-color': {
    token: 'segmented-outline-border-color',
    consumer: 'segmented.divider',
    property: 'background-color',
    selector: '.wd-segmented__divider'
  },
  'divider-width': { token: 'segmented-border-width', consumer: 'segmented.divider', property: 'width', selector: '.wd-segmented__divider' },
  'item-color': { token: 'segmented-item-color', consumer: 'segmented.text', property: 'color', selector: '.wd-segmented__text--item-color' },
  'item-color-active': {
    token: 'segmented-item-color-active',
    consumer: 'segmented.text',
    property: 'color',
    selector: '.wd-segmented__text--item-color-active'
  },
  'item-disabled-opacity': {
    token: 'segmented-item-disabled-opacity',
    consumer: 'segmented.item',
    property: 'opacity',
    selector: '.wd-segmented__item--item-disabled-opacity'
  },
  'item-font-size': { token: 'segmented-item-font-size', consumer: 'segmented.text', property: 'font-size', selector: '.wd-segmented__text' },
  'item-font-weight': {
    token: 'segmented-item-font-weight',
    consumer: 'segmented.text',
    property: 'font-weight',
    selector: '.wd-segmented__text--item-font-weight'
  },
  'item-font-weight-active': {
    token: 'segmented-item-font-weight-active',
    consumer: 'segmented.text',
    property: 'font-weight',
    selector: '.wd-segmented__text--item-font-weight-active'
  },
  'item-line-height': { token: 'segmented-item-line-height', consumer: 'segmented.text', property: 'line-height', selector: '.wd-segmented__text' },
  'item-padding': { token: 'segmented-item-padding', consumer: 'segmented.item', property: 'padding', selector: '.wd-segmented__item--item-padding' },
  'item-radius': { token: 'segmented-radius', consumer: 'segmented.item', property: 'border-radius', selector: '.wd-segmented__item--radius' },
  'outline-bg': { token: 'segmented-outline-bg', consumer: 'segmented.root', property: 'background-color', selector: '.wd-segmented--outline-bg' },
  'outline-border-color': {
    token: 'segmented-outline-border-color',
    consumer: 'segmented.root',
    property: 'border-color',
    selector: '.wd-segmented--outline-border-color'
  },
  'outline-item-bg-active': {
    token: 'segmented-outline-item-bg-active',
    consumer: 'segmented.item',
    property: 'background-color',
    selector: '.wd-segmented__item--outline-item-bg-active'
  },
  'outline-item-bg-active-disabled': {
    token: 'segmented-outline-item-bg-active-disabled',
    consumer: 'segmented.item',
    property: 'background-color',
    selector: '.wd-segmented__item--outline-item-bg-active-disabled'
  },
  'outline-item-color': {
    token: 'segmented-outline-item-color',
    consumer: 'segmented.text',
    property: 'color',
    selector: '.wd-segmented__text--outline-item-color'
  },
  'outline-item-color-active': {
    token: 'segmented-outline-item-color-active',
    consumer: 'segmented.text',
    property: 'color',
    selector: '.wd-segmented__text--outline-item-color-active'
  },
  'outline-item-disabled-color': {
    token: 'segmented-outline-item-disabled-color',
    consumer: 'segmented.text',
    property: 'color',
    selector: '.wd-segmented__text--outline-item-disabled-color'
  },
  'outline-item-padding': {
    token: 'segmented-outline-item-padding',
    consumer: 'segmented.item',
    property: 'padding',
    selector: '.wd-segmented__item--outline-item-padding'
  },
  'outline-padding': {
    token: 'segmented-outline-padding',
    consumer: 'segmented.root',
    property: 'padding',
    selector: '.wd-segmented--outline-padding'
  },
  'outline-radius': {
    token: 'segmented-outline-radius',
    consumer: 'segmented.item',
    property: 'border-radius',
    selector: '.wd-segmented__item--outline-radius'
  },
  radius: { token: 'segmented-radius', consumer: 'segmented.root', property: 'border-radius', selector: '.wd-segmented' },
  'slider-radius': { token: 'segmented-radius', consumer: 'segmented.slider', property: 'border-radius', selector: '.wd-segmented__slider' }
} as const satisfies ThemeRoleMap
