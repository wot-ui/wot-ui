// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const indexBarTheme = {
  'current-bg': {
    token: 'index-bar-current-index-bg',
    consumer: 'index-bar.current',
    property: 'background-color',
    selector: '.wd-index-bar__current-index'
  },
  'current-color': {
    token: 'index-bar-current-index-color',
    consumer: 'index-bar.current',
    property: 'color',
    selector: '.wd-index-bar__current-index'
  },
  'current-font-size': {
    token: 'index-bar-current-index-font-size',
    consumer: 'index-bar.current',
    property: 'font-size',
    selector: '.wd-index-bar__current-index'
  },
  'current-height': {
    token: 'index-bar-current-index-size',
    consumer: 'index-bar.current',
    property: 'height',
    selector: '.wd-index-bar__current-index'
  },
  'current-text-color': {
    token: 'index-bar-current-index-color',
    consumer: 'index-bar.current-text',
    property: 'color',
    selector: '.wd-index-bar__current-index-text'
  },
  'current-text-font-size': {
    token: 'index-bar-current-index-font-size',
    consumer: 'index-bar.current-text',
    property: 'font-size',
    selector: '.wd-index-bar__current-index-text'
  },
  'current-width': {
    token: 'index-bar-current-index-size',
    consumer: 'index-bar.current',
    property: 'width',
    selector: '.wd-index-bar__current-index'
  },
  'current-z-index': {
    token: 'index-bar-current-index-z-index',
    consumer: 'index-bar.current',
    property: 'z-index',
    selector: '.wd-index-bar__current-index'
  },
  'index-height': { token: 'index-bar-index-height', consumer: 'index-bar.index', property: 'height', selector: '.wd-index-bar__index' },
  'index-radius': {
    token: 'index-bar-index-border-radius',
    consumer: 'index-bar.index',
    property: 'border-radius',
    selector: '.wd-index-bar__index'
  },
  'index-text-color': { token: 'index-bar-index-color', consumer: 'index-bar.index-text', property: 'color', selector: '.wd-index-bar__index-text' },
  'index-text-font-size': {
    token: 'index-bar-index-font-size',
    consumer: 'index-bar.index-text',
    property: 'font-size',
    selector: '.wd-index-bar__index-text'
  },
  'index-text-font-weight': {
    token: 'index-bar-index-font-weight',
    consumer: 'index-bar.index-text',
    property: 'font-weight',
    selector: '.wd-index-bar__index-text'
  },
  'index-text-line-height': {
    token: 'index-bar-index-height',
    consumer: 'index-bar.index-text',
    property: 'line-height',
    selector: '.wd-index-bar__index-text'
  },
  'index-width': { token: 'index-bar-index-width', consumer: 'index-bar.index', property: 'width', selector: '.wd-index-bar__index' },
  'sidebar-right': { token: 'index-bar-sidebar-right', consumer: 'index-bar.sidebar', property: 'right', selector: '.wd-index-bar__sidebar' }
} as const satisfies ThemeRoleMap
