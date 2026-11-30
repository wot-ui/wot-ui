// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const floatingPanelTheme = {
  'bar-bg': {
    token: 'floating-panel-bar-bg',
    consumer: 'floating-panel.bar',
    property: 'background-color',
    selector: '.wd-floating-panel__header-bar--bg'
  },
  'bar-height': {
    token: 'floating-panel-bar-height',
    consumer: 'floating-panel.bar',
    property: 'height',
    selector: '.wd-floating-panel__header-bar--height'
  },
  'bar-radius': {
    token: 'floating-panel-bar-radius',
    consumer: 'floating-panel.bar',
    property: 'border-radius',
    selector: '.wd-floating-panel__header-bar--radius'
  },
  'bar-width': {
    token: 'floating-panel-bar-width',
    consumer: 'floating-panel.bar',
    property: 'width',
    selector: '.wd-floating-panel__header-bar--width'
  },
  'bg-background': {
    token: 'floating-panel-bg',
    consumer: 'floating-panel.background',
    property: 'background-color',
    selector: '.wd-floating-panel__background--bg'
  },
  'bg-root': { token: 'floating-panel-bg', consumer: 'floating-panel.root', property: 'background-color', selector: '.wd-floating-panel--bg' },
  'content-bg': {
    token: 'floating-panel-content-bg',
    consumer: 'floating-panel.content',
    property: 'background-color',
    selector: '.wd-floating-panel__content--bg'
  },
  'header-height': {
    token: 'floating-panel-header-height',
    consumer: 'floating-panel.header',
    property: 'height',
    selector: '.wd-floating-panel__header--height'
  },
  'radius-top-left': {
    token: 'floating-panel-radius',
    consumer: 'floating-panel.root',
    property: 'border-top-left-radius',
    selector: '.wd-floating-panel--border-top-left-radius'
  },
  'radius-top-right': {
    token: 'floating-panel-radius',
    consumer: 'floating-panel.root',
    property: 'border-top-right-radius',
    selector: '.wd-floating-panel--border-top-right-radius'
  },
  'z-index': { token: 'floating-panel-z-index', consumer: 'floating-panel.root', property: 'z-index', selector: '.wd-floating-panel--z-index' }
} as const satisfies ThemeRoleMap
