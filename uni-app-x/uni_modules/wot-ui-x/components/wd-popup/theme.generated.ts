// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const popupTheme = {
  bg: { token: 'popup-bg', consumer: 'popup.panel', property: 'background-color', selector: '.wd-popup__panel--bg' },
  'close-color': { token: 'popup-close-color', consumer: 'popup.close', property: 'color', selector: '.wd-popup__close-values--color' },
  'close-font-size': { token: 'popup-close-size', consumer: 'popup.close', property: 'font-size', selector: '.wd-popup__close-values--size' },
  'close-margin-right': { token: 'popup-close-margin', consumer: 'popup.close-position', property: 'right', selector: '.wd-popup__close--right' },
  'close-margin-top': { token: 'popup-close-margin', consumer: 'popup.close-position', property: 'top', selector: '.wd-popup__close--top' },
  'radius-bottom-left': {
    token: 'popup-radius',
    consumer: 'popup.panel',
    property: 'border-bottom-left-radius',
    selector: '.wd-popup__panel--radius-bottom-left'
  },
  'radius-bottom-right': {
    token: 'popup-radius',
    consumer: 'popup.panel',
    property: 'border-bottom-right-radius',
    selector: '.wd-popup__panel--radius-bottom-right'
  },
  'radius-top-left': {
    token: 'popup-radius',
    consumer: 'popup.panel',
    property: 'border-top-left-radius',
    selector: '.wd-popup__panel--radius-top-left'
  },
  'radius-top-right': {
    token: 'popup-radius',
    consumer: 'popup.panel',
    property: 'border-top-right-radius',
    selector: '.wd-popup__panel--radius-top-right'
  }
} as const satisfies ThemeRoleMap
