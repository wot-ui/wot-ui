// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const pickerViewTheme = {
  'column-item-color': {
    token: 'picker-view-column-item-color',
    consumer: 'picker-view.item-text',
    property: 'color',
    selector: '.wd-picker-view__column-item-text--color'
  },
  'column-item-disabled-color': {
    token: 'picker-view-column-item-disabled-color',
    consumer: 'picker-view.item-text',
    property: 'color',
    selector: '.wd-picker-view__column-item-text--disabled-color'
  },
  'column-item-font-size': {
    token: 'picker-view-column-item-font-size',
    consumer: 'picker-view.item-text',
    property: 'font-size',
    selector: '.wd-picker-view__column-item-text--font-size'
  },
  'column-item-font-weight-active': {
    token: 'picker-view-column-item-font-weight-active',
    consumer: 'picker-view.item-text',
    property: 'font-weight',
    selector: '.wd-picker-view__column-item-text--font-weight-active'
  },
  'column-item-padding': {
    token: 'picker-view-column-item-padding',
    consumer: 'picker-view.item',
    property: 'padding',
    selector: '.wd-picker-view__column-item--padding'
  },
  'disabled-opacity': {
    token: 'picker-view-disabled-opacity',
    consumer: 'picker-view.item-text',
    property: 'opacity',
    selector: '.wd-picker-view__column-item-text--disabled-opacity'
  },
  'mask-bg': { token: 'picker-view-mask-bg', consumer: 'picker-view.mask', property: 'background-image', selector: '.wd-picker-view__mask-bg-probe' },
  'mask-end-color': {
    token: 'picker-view-mask-end-color',
    consumer: 'picker-view.mask',
    property: 'color',
    selector: '.wd-picker-view__mask-end-probe'
  },
  'mask-start-color': {
    token: 'picker-view-mask-start-color',
    consumer: 'picker-view.mask',
    property: 'color',
    selector: '.wd-picker-view__mask-start-probe'
  },
  padding: { token: 'picker-view-padding', consumer: 'picker-view.root', property: 'padding', selector: '.wd-picker-view--padding' },
  'roller-bg': {
    token: 'picker-view-roller-bg',
    consumer: 'picker-view.roller',
    property: 'background-color',
    selector: '.wd-picker-view__roller--bg'
  },
  'roller-border-radius': {
    token: 'picker-view-roller-border-radius',
    consumer: 'picker-view.roller',
    property: 'border-radius',
    selector: '.wd-picker-view__roller--border-radius'
  },
  'root-background': { token: 'picker-view-bg', consumer: 'picker-view.root', property: 'background-color', selector: '.wd-picker-view--bg' }
} as const satisfies ThemeRoleMap
