// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const dropMenuItemTheme = {
  'option-padding': {
    token: 'drop-item-option-padding',
    consumer: 'drop-item.option',
    property: 'padding',
    selector: '.wd-drop-menu-item__option--padding'
  },
  'popup-border-top': {
    token: 'drop-item-popup-border-top',
    consumer: 'drop-item.popup',
    property: 'border-top',
    selector: '.wd-drop-menu-item__popup--border-top'
  },
  'text-color': {
    token: 'drop-item-text-color',
    consumer: 'drop-item.title-text',
    property: 'color',
    selector: '.wd-drop-menu-item__title-text--color'
  },
  'text-color-active': {
    token: 'drop-item-text-color-active',
    consumer: 'drop-item.title-text-active',
    property: 'color',
    selector: '.wd-drop-menu-item__title-text--color-active'
  },
  'text-font-size': {
    token: 'drop-item-text-font-size',
    consumer: 'drop-item.title-text-font-size',
    property: 'font-size',
    selector: '.wd-drop-menu-item__title-text--font-size'
  },
  'text-line-height': {
    token: 'drop-item-text-line-height',
    consumer: 'drop-item.title-text-line-height',
    property: 'line-height',
    selector: '.wd-drop-menu-item__title-text--line-height'
  },
  'tip-color': { token: 'drop-item-tip-color', consumer: 'drop-item.tip', property: 'color', selector: '.wd-drop-menu-item__tip--color' },
  'tip-color-active': {
    token: 'drop-item-tip-color-active',
    consumer: 'drop-item.tip-active',
    property: 'color',
    selector: '.wd-drop-menu-item__tip--color-active'
  },
  'tip-font-size': {
    token: 'drop-item-tip-font-size',
    consumer: 'drop-item.tip-font-size',
    property: 'font-size',
    selector: '.wd-drop-menu-item__tip--font-size'
  },
  'tip-line-height': {
    token: 'drop-item-tip-line-height',
    consumer: 'drop-item.tip-line-height',
    property: 'line-height',
    selector: '.wd-drop-menu-item__tip--line-height'
  },
  'tip-spacing': {
    token: 'drop-item-tip-spacing',
    consumer: 'drop-item.tip-spacing',
    property: 'margin-left',
    selector: '.wd-drop-menu-item__tip--spacing'
  }
} as const satisfies ThemeRoleMap
