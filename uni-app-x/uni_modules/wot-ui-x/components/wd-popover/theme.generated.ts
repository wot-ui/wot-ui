// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const popoverTheme = decodeThemeRoles(
  'popover-',
  '.wd-popover--',
  ['popover.container', 'popover.close-padding', 'popover.inner', 'popover.menu-item', 'popover.menu', 'popover.menu-text'],
  [
    'background-color',
    'padding',
    'color',
    'font-size',
    'line-height',
    'border-top-color',
    'padding-bottom',
    'padding-top',
    'padding-left',
    'padding-right',
    'border-radius',
    'box-shadow'
  ],
  {
    bg: [0, 0, '', '.wd-popover__container--bg'],
    'close-padding': [1, 1, 'popover-close-icon-padding', '.wd-popover__close--padding'],
    'inner-color': [2, 2, 'popover-color', '.wd-popover__inner--text'],
    'inner-font-size': [2, 3, 'popover-font-size', '.wd-popover__inner--text'],
    'inner-line-height': [2, 4, 'popover-line-height', '.wd-popover__inner--text'],
    'inner-padding': [2, 1, 'popover-padding', '.wd-popover__inner--padding'],
    'menu-item-border-color': [3, 5, 'popover-border-color', '.wd-popover__menu-item--border'],
    'menu-item-padding-bottom': [3, 6, 'popover-padding', '.wd-popover__menu-item--padding'],
    'menu-item-padding-top': [3, 7, 'popover-padding', '.wd-popover__menu-item--padding'],
    'menu-padding-left': [4, 8, 'popover-padding', '.wd-popover__menu--padding'],
    'menu-padding-right': [4, 9, 'popover-padding', '.wd-popover__menu--padding'],
    'menu-text-color': [5, 2, 'popover-color', '.wd-popover__text--text'],
    'menu-text-font-size': [5, 3, 'popover-font-size', '.wd-popover__text--text'],
    'menu-text-line-height': [5, 4, 'popover-line-height', '.wd-popover__text--text'],
    radius: [0, 10, '', '.wd-popover__container--radius'],
    shadow: [0, 11, 'popover-box-shadow', '.wd-popover__container--shadow']
  }
)
