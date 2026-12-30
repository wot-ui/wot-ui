// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const cascaderTheme = decodeThemeRoles(
  'cascader-',
  '.wd-cascader--',
  [
    'cascader.panel',
    'cascader.confirm-text',
    'cascader.confirm-text-disabled',
    'cascader.list',
    'cascader.list-item-label',
    'cascader.list-item-label-selected',
    'cascader.list-item-disabled',
    'cascader.list-item',
    'cascader.list-item-tip',
    'cascader.loading'
  ],
  ['background-color', 'color', 'opacity', 'font-size', 'font-weight', 'line-height', 'height', 'padding', 'margin-top'],
  {
    bg: [0, 0, '', '.wd-cascader__panel--bg'],
    'confirm-color': [1, 1, '', '.wd-cascader__action-confirm--color'],
    'confirm-disabled-opacity': [2, 2, 'cascader-confirm-opacity-disabled', '.wd-cascader__action-confirm--opacity-disabled'],
    'confirm-font-size': [1, 3, '', '.wd-cascader__action-confirm--font-size'],
    'confirm-font-weight': [1, 4, '', '.wd-cascader__action-confirm--font-weight'],
    'confirm-line-height': [1, 5, '', '.wd-cascader__action-confirm--line-height'],
    'list-height-list': [3, 6, 'cascader-list-height', '.wd-cascader__list--height'],
    'list-height-panel': [0, 6, 'cascader-list-height', '.wd-cascader__panel--height'],
    'list-item-color': [4, 1, '', '.wd-cascader__list-item-label--color'],
    'list-item-color-checked': [5, 1, '', '.wd-cascader__list-item-label--color-checked'],
    'list-item-font-size': [4, 3, '', '.wd-cascader__list-item-label--font-size'],
    'list-item-font-weight-checked': [5, 4, '', '.wd-cascader__list-item-label--font-weight-checked'],
    'list-item-line-height': [4, 5, '', '.wd-cascader__list-item-label--line-height'],
    'list-item-opacity-disabled': [6, 2, '', '.wd-cascader__list-item--opacity-disabled'],
    'list-item-padding': [7, 7, '', '.wd-cascader__list-item--padding'],
    'list-tip-color': [8, 1, '', '.wd-cascader__list-item-tip--color'],
    'list-tip-font-size': [8, 3, '', '.wd-cascader__list-item-tip--font-size'],
    'list-tip-line-height': [8, 5, '', '.wd-cascader__list-item-tip--line-height'],
    'list-tip-margin-top': [8, 8, '', '.wd-cascader__list-item-tip--margin-top'],
    'loading-height': [9, 6, 'cascader-list-height', '.wd-cascader__loading--height'],
    'loading-opacity': [3, 2, '', '.wd-cascader__list--opacity']
  }
)
