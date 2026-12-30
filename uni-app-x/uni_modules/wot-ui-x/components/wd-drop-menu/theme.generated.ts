// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const dropMenuTheme = decodeThemeRoles(
  'drop-menu-',
  '.wd-drop-menu--',
  [
    'drop-menu.option-title-text-active',
    'drop-menu.option-title-text-weight',
    'drop-menu.option-title-icon-spacing',
    'drop-menu.option',
    'drop-menu.list',
    'drop-menu.option-disabled',
    'drop-menu.option-padding',
    'drop-menu.option-title-text',
    'drop-menu.option-title-text-font-size',
    'drop-menu.option-title-text-line-height'
  ],
  ['color', 'font-weight', 'margin-left', 'height', 'background-color', 'opacity', 'padding', 'font-size', 'line-height'],
  {
    'active-text-color': [0, 0, 'drop-menu-text-color-active', '.wd-drop-menu__option-title-text--color-active'],
    'active-text-font-weight': [1, 1, 'drop-menu-text-font-weight-active', '.wd-drop-menu__option-title-text--font-weight-active'],
    'arrow-spacing': [2, 2, '', '.wd-drop-menu__option-title-icon--spacing'],
    height: [3, 3, '', '.wd-drop-menu__option--height'],
    'list-bg': [4, 4, '', '.wd-drop-menu__list--bg'],
    'option-disabled-opacity': [5, 5, 'drop-menu-option-opacity-disabled', '.wd-drop-menu__option--opacity-disabled'],
    'option-padding': [6, 6, '', '.wd-drop-menu__option--padding'],
    'text-color': [7, 0, '', '.wd-drop-menu__option-title-text--color'],
    'text-font-size': [8, 7, '', '.wd-drop-menu__option-title-text--font-size'],
    'text-line-height': [9, 8, '', '.wd-drop-menu__option-title-text--line-height']
  }
)
