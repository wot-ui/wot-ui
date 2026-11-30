// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const popoverTheme = {
  bg: { token: 'popover-bg', consumer: 'popover.container', property: 'background-color', selector: '.wd-popover__container--bg' },
  'close-padding': {
    token: 'popover-close-icon-padding',
    consumer: 'popover.close-padding',
    property: 'padding',
    selector: '.wd-popover__close--padding'
  },
  'inner-color': { token: 'popover-color', consumer: 'popover.inner', property: 'color', selector: '.wd-popover__inner--text' },
  'inner-font-size': { token: 'popover-font-size', consumer: 'popover.inner', property: 'font-size', selector: '.wd-popover__inner--text' },
  'inner-line-height': { token: 'popover-line-height', consumer: 'popover.inner', property: 'line-height', selector: '.wd-popover__inner--text' },
  'inner-padding': { token: 'popover-padding', consumer: 'popover.inner', property: 'padding', selector: '.wd-popover__inner--padding' },
  'menu-item-border-color': {
    token: 'popover-border-color',
    consumer: 'popover.menu-item',
    property: 'border-top-color',
    selector: '.wd-popover__menu-item--border'
  },
  'menu-item-padding-bottom': {
    token: 'popover-padding',
    consumer: 'popover.menu-item',
    property: 'padding-bottom',
    selector: '.wd-popover__menu-item--padding'
  },
  'menu-item-padding-top': {
    token: 'popover-padding',
    consumer: 'popover.menu-item',
    property: 'padding-top',
    selector: '.wd-popover__menu-item--padding'
  },
  'menu-padding-left': { token: 'popover-padding', consumer: 'popover.menu', property: 'padding-left', selector: '.wd-popover__menu--padding' },
  'menu-padding-right': { token: 'popover-padding', consumer: 'popover.menu', property: 'padding-right', selector: '.wd-popover__menu--padding' },
  'menu-text-color': { token: 'popover-color', consumer: 'popover.menu-text', property: 'color', selector: '.wd-popover__text--text' },
  'menu-text-font-size': { token: 'popover-font-size', consumer: 'popover.menu-text', property: 'font-size', selector: '.wd-popover__text--text' },
  'menu-text-line-height': {
    token: 'popover-line-height',
    consumer: 'popover.menu-text',
    property: 'line-height',
    selector: '.wd-popover__text--text'
  },
  radius: { token: 'popover-radius', consumer: 'popover.container', property: 'border-radius', selector: '.wd-popover__container--radius' },
  shadow: { token: 'popover-box-shadow', consumer: 'popover.container', property: 'box-shadow', selector: '.wd-popover__container--shadow' }
} as const satisfies ThemeRoleMap
