// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const sortButtonTheme = decodeThemeRoles(
  'sort-button-',
  '.wd-sort-button--',
  ['sort-button.icon', 'sort-button.root', 'sort-button.line', 'sort-button.right', 'sort-button.text', 'sort-button.wrapper'],
  ['color', 'height', 'bottom', 'background-color', 'width', 'margin-left', 'font-size', 'font-weight', 'line-height'],
  {
    'down-icon-color': [0, 0, 'sort-button-icon-color', '.wd-sort-button__down-icon-probe'],
    'down-icon-color-active': [0, 0, 'sort-button-icon-color-active', '.wd-sort-button__down-icon-probe--active'],
    height: [1, 1, '', '.wd-sort-button'],
    'line-bottom': [2, 2, '', '.wd-sort-button__line'],
    'line-color': [2, 3, '', '.wd-sort-button__line'],
    'line-width': [2, 4, '', '.wd-sort-button__line'],
    'right-spacing-left': [3, 5, '', '.wd-sort-button__right'],
    'text-color': [4, 0, 'sort-button-color', '.wd-sort-button__text'],
    'text-color-active': [4, 0, 'sort-button-color-active', '.wd-sort-button__text--active'],
    'text-font-size': [4, 6, '', '.wd-sort-button__text'],
    'text-font-weight-active': [4, 7, 'sort-button-font-weight-active', '.wd-sort-button__text--active'],
    'text-line-height': [4, 8, '', '.wd-sort-button__text'],
    'up-icon-color': [0, 0, 'sort-button-icon-color', '.wd-sort-button__up-icon-probe'],
    'up-icon-color-active': [0, 0, 'sort-button-icon-color-active', '.wd-sort-button__up-icon-probe--active'],
    'wrapper-color': [5, 0, 'sort-button-color', '.wd-sort-button__wrapper'],
    'wrapper-font-size': [5, 6, 'sort-button-text-font-size', '.wd-sort-button__wrapper'],
    'wrapper-line-height': [5, 8, 'sort-button-text-line-height', '.wd-sort-button__wrapper']
  }
)
