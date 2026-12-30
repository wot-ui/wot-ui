// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const gridItemTheme = decodeThemeRoles(
  'grid-item-',
  '.wd-grid-item--',
  ['grid-item.content', 'grid-item.border', 'grid-item.text', 'grid-item.hover', 'grid-item.spacing'],
  [
    'background-color',
    'border-color',
    'height',
    'width',
    'border-width',
    'font-size',
    'line-height',
    'padding',
    'margin-bottom',
    'margin-left',
    'margin-right',
    'margin-top',
    'color'
  ],
  {
    bg: [0, 0, '', '.wd-grid-item__content'],
    'border-bg': [1, 0, 'grid-item-border-color', '.wd-grid-item__border'],
    'border-color': [1, 1, '', '.wd-grid-item__content--around'],
    'border-height': [1, 2, 'grid-item-border-width', '.wd-grid-item__border--top'],
    'border-thickness': [1, 3, 'grid-item-border-width', '.wd-grid-item__border--right'],
    'border-width': [1, 4, '', '.wd-grid-item__content--around'],
    'font-size': [2, 5, '', '.wd-grid-item__text'],
    'hover-bg': [3, 0, '', '.wd-grid-item__content--hover'],
    'line-height': [2, 6, '', '.wd-grid-item__text'],
    padding: [0, 7, '', '.wd-grid-item__content'],
    'spacing-bottom': [4, 8, 'grid-item-text-spacing', '.wd-grid-item__text--spacing-bottom'],
    'spacing-left': [4, 9, 'grid-item-text-spacing', '.wd-grid-item__text--spacing-left'],
    'spacing-right': [4, 10, 'grid-item-text-spacing', '.wd-grid-item__text--spacing-right'],
    'spacing-top': [4, 11, 'grid-item-text-spacing', '.wd-grid-item__text--spacing-top'],
    'text-color': [2, 12, '', '.wd-grid-item__text']
  }
)
