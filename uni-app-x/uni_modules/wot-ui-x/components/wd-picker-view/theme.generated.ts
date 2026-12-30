// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const pickerViewTheme = decodeThemeRoles(
  'picker-view-',
  '.wd-picker-view--',
  ['picker-view.item-text', 'picker-view.item', 'picker-view.mask', 'picker-view.root', 'picker-view.roller'],
  ['color', 'font-size', 'font-weight', 'padding', 'opacity', 'background-image', 'background-color', 'border-radius'],
  {
    'column-item-color': [0, 0, '', '.wd-picker-view__column-item-text--color'],
    'column-item-disabled-color': [0, 0, '', '.wd-picker-view__column-item-text--disabled-color'],
    'column-item-font-size': [0, 1, '', '.wd-picker-view__column-item-text--font-size'],
    'column-item-font-weight-active': [0, 2, '', '.wd-picker-view__column-item-text--font-weight-active'],
    'column-item-padding': [1, 3, '', '.wd-picker-view__column-item--padding'],
    'disabled-opacity': [0, 4, '', '.wd-picker-view__column-item-text--disabled-opacity'],
    'mask-bg': [2, 5, '', '.wd-picker-view__mask-bg-probe'],
    'mask-end-color': [2, 0, '', '.wd-picker-view__mask-end-probe'],
    'mask-start-color': [2, 0, '', '.wd-picker-view__mask-start-probe'],
    padding: [3, 3],
    'roller-bg': [4, 6, '', '.wd-picker-view__roller--bg'],
    'roller-border-radius': [4, 7, '', '.wd-picker-view__roller--border-radius'],
    'root-background': [3, 6, 'picker-view-bg', '.wd-picker-view--bg']
  }
)
