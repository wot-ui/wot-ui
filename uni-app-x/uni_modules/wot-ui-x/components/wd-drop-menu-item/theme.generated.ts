// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const dropMenuItemTheme = decodeThemeRoles(
  'drop-menu-item-',
  '.wd-drop-menu-item--',
  [
    'drop-item.option',
    'drop-item.popup',
    'drop-item.title-text',
    'drop-item.title-text-active',
    'drop-item.title-text-font-size',
    'drop-item.title-text-line-height',
    'drop-item.tip',
    'drop-item.tip-active',
    'drop-item.tip-font-size',
    'drop-item.tip-line-height',
    'drop-item.tip-spacing'
  ],
  ['padding', 'border-top', 'color', 'font-size', 'line-height', 'margin-left'],
  {
    'option-padding': [0, 0, 'drop-item-option-padding', '.wd-drop-menu-item__option--padding'],
    'popup-border-top': [1, 1, 'drop-item-popup-border-top', '.wd-drop-menu-item__popup--border-top'],
    'text-color': [2, 2, 'drop-item-text-color', '.wd-drop-menu-item__title-text--color'],
    'text-color-active': [3, 2, 'drop-item-text-color-active', '.wd-drop-menu-item__title-text--color-active'],
    'text-font-size': [4, 3, 'drop-item-text-font-size', '.wd-drop-menu-item__title-text--font-size'],
    'text-line-height': [5, 4, 'drop-item-text-line-height', '.wd-drop-menu-item__title-text--line-height'],
    'tip-color': [6, 2, 'drop-item-tip-color', '.wd-drop-menu-item__tip--color'],
    'tip-color-active': [7, 2, 'drop-item-tip-color-active', '.wd-drop-menu-item__tip--color-active'],
    'tip-font-size': [8, 3, 'drop-item-tip-font-size', '.wd-drop-menu-item__tip--font-size'],
    'tip-line-height': [9, 4, 'drop-item-tip-line-height', '.wd-drop-menu-item__tip--line-height'],
    'tip-spacing': [10, 5, 'drop-item-tip-spacing', '.wd-drop-menu-item__tip--spacing']
  }
)
