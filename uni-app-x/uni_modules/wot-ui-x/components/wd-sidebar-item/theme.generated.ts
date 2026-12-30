// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const sidebarItemTheme = decodeThemeRoles(
  'sidebar-item-',
  '.wd-sidebar-item--',
  ['sidebar-item.root', 'sidebar-item.label', 'sidebar-item.icon', 'sidebar-item.indicator', 'sidebar-item.content'],
  [
    'background-color',
    'color',
    'font-size',
    'font-weight',
    'margin-right',
    'height',
    'border-radius',
    'width',
    'line-height',
    'min-height',
    'padding',
    'border-bottom-right-radius',
    'border-top-right-radius'
  ],
  {
    bg: [0, 0],
    'bg-active': [0, 0],
    color: [0, 1, '', '.wd-sidebar-item'],
    'color-active': [0, 1],
    'color-disabled': [0, 1],
    'font-size': [0, 2, '', '.wd-sidebar-item'],
    'font-weight-active': [1, 3, '', '.wd-sidebar-item__label--font-weight-active'],
    'icon-margin-right': [2, 4, '', '.wd-sidebar-item__icon-margin-probe'],
    'icon-size': [2, 2, '', '.wd-sidebar-item__icon-size-probe'],
    'indicator-color': [3, 0, 'sidebar-item-color-active', '.wd-sidebar-item__indicator'],
    'indicator-height': [3, 5, '', '.wd-sidebar-item__indicator'],
    'indicator-radius': [3, 6, 'sidebar-item-indicator-width', '.wd-sidebar-item__indicator'],
    'indicator-width': [3, 7, '', '.wd-sidebar-item__indicator'],
    'label-color': [1, 1, 'sidebar-item-color', '.wd-sidebar-item__label'],
    'label-color-active': [1, 1, 'sidebar-item-color-active', '.wd-sidebar-item__label--color-active'],
    'label-color-disabled': [1, 1, 'sidebar-item-color-disabled', '.wd-sidebar-item__label--color-disabled'],
    'label-font-size': [1, 2, 'sidebar-item-font-size', '.wd-sidebar-item__label'],
    'label-line-height': [1, 8, 'sidebar-item-line-height', '.wd-sidebar-item__label'],
    'line-height': [0, 8, '', '.wd-sidebar-item'],
    'min-height': [0, 9, '', '.wd-sidebar-item'],
    padding: [4, 10, '', '.wd-sidebar-item__content'],
    'prefix-radius': [0, 11, 'sidebar-item-border-radius', '.wd-sidebar-item--prefix'],
    'suffix-radius': [0, 12, 'sidebar-item-border-radius', '.wd-sidebar-item--suffix']
  }
)
