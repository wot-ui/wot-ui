// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const popupTheme = decodeThemeRoles(
  'popup-',
  '.wd-popup--',
  ['popup.panel', 'popup.close', 'popup.close-position'],
  [
    'background-color',
    'color',
    'font-size',
    'right',
    'top',
    'border-bottom-left-radius',
    'border-bottom-right-radius',
    'border-top-left-radius',
    'border-top-right-radius'
  ],
  {
    bg: [0, 0, '', '.wd-popup__panel--bg'],
    'close-color': [1, 1, '', '.wd-popup__close-values--color'],
    'close-font-size': [1, 2, 'popup-close-size', '.wd-popup__close-values--size'],
    'close-margin-right': [2, 3, 'popup-close-margin', '.wd-popup__close--right'],
    'close-margin-top': [2, 4, 'popup-close-margin', '.wd-popup__close--top'],
    'radius-bottom-left': [0, 5, 'popup-radius', '.wd-popup__panel--radius-bottom-left'],
    'radius-bottom-right': [0, 6, 'popup-radius', '.wd-popup__panel--radius-bottom-right'],
    'radius-top-left': [0, 7, 'popup-radius', '.wd-popup__panel--radius-top-left'],
    'radius-top-right': [0, 8, 'popup-radius', '.wd-popup__panel--radius-top-right']
  }
)
