// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const segmentedTheme = decodeThemeRoles(
  'segmented-',
  '.wd-segmented--',
  ['segmented.root', 'segmented.divider', 'segmented.text', 'segmented.item', 'segmented.slider'],
  [
    'border-width',
    'background-color',
    'width',
    'color',
    'opacity',
    'font-size',
    'font-weight',
    'line-height',
    'padding',
    'border-radius',
    'border-color'
  ],
  {
    'border-width': [0, 0],
    'divider-color': [1, 1, 'segmented-outline-border-color', '.wd-segmented__divider'],
    'divider-width': [1, 2, 'segmented-border-width', '.wd-segmented__divider'],
    'item-color': [2, 3, '', '.wd-segmented__text--item-color'],
    'item-color-active': [2, 3, '', '.wd-segmented__text--item-color-active'],
    'item-disabled-opacity': [3, 4, '', '.wd-segmented__item--item-disabled-opacity'],
    'item-font-size': [2, 5, '', '.wd-segmented__text'],
    'item-font-weight': [2, 6, '', '.wd-segmented__text--item-font-weight'],
    'item-font-weight-active': [2, 6, '', '.wd-segmented__text--item-font-weight-active'],
    'item-line-height': [2, 7, '', '.wd-segmented__text'],
    'item-padding': [3, 8, '', '.wd-segmented__item--item-padding'],
    'item-radius': [3, 9, 'segmented-radius', '.wd-segmented__item--radius'],
    'outline-bg': [0, 1],
    'outline-border-color': [0, 10],
    'outline-item-bg-active': [3, 1, '', '.wd-segmented__item--outline-item-bg-active'],
    'outline-item-bg-active-disabled': [3, 1, '', '.wd-segmented__item--outline-item-bg-active-disabled'],
    'outline-item-color': [2, 3, '', '.wd-segmented__text--outline-item-color'],
    'outline-item-color-active': [2, 3, '', '.wd-segmented__text--outline-item-color-active'],
    'outline-item-disabled-color': [2, 3, '', '.wd-segmented__text--outline-item-disabled-color'],
    'outline-item-padding': [3, 8, '', '.wd-segmented__item--outline-item-padding'],
    'outline-padding': [0, 8],
    'outline-radius': [3, 9, '', '.wd-segmented__item--outline-radius'],
    radius: [0, 9, '', '.wd-segmented'],
    'slider-radius': [4, 9, 'segmented-radius', '.wd-segmented__slider']
  }
)
