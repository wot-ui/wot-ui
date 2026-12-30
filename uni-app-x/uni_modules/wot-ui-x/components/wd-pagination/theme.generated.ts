// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const paginationTheme = decodeThemeRoles(
  'pagination-',
  '.wd-pagination--',
  ['pagination.root', 'pagination.message', 'pagination.nav', 'pagination.size'],
  ['background-color', 'color', 'font-size', 'line-height', 'margin-top', 'min-width', 'padding', 'margin'],
  {
    bg: [0, 0, '', '.wd-pagination'],
    'message-color': [1, 1, '', '.wd-pagination__message-text'],
    'message-font-size': [1, 2, '', '.wd-pagination__message-text'],
    'message-line-height': [1, 3, '', '.wd-pagination__message-text'],
    'message-margin-top': [1, 4, '', '.wd-pagination__message'],
    'nav-width': [2, 5, '', '.wd-pagination__nav'],
    padding: [0, 6, '', '.wd-pagination'],
    'size-color-separator': [3, 1, 'pagination-size-color', '.wd-pagination__separator'],
    'size-color-total': [3, 1, 'pagination-size-color', '.wd-pagination__total'],
    'size-current-color': [3, 1, '', '.wd-pagination__current'],
    'size-font-size-current': [3, 2, 'pagination-size-font-size', '.wd-pagination__current'],
    'size-font-size-separator': [3, 2, 'pagination-size-font-size', '.wd-pagination__separator'],
    'size-font-size-total': [3, 2, 'pagination-size-font-size', '.wd-pagination__total'],
    'size-line-height-current': [3, 3, 'pagination-size-line-height', '.wd-pagination__current'],
    'size-line-height-separator': [3, 3, 'pagination-size-line-height', '.wd-pagination__separator'],
    'size-line-height-total': [3, 3, 'pagination-size-line-height', '.wd-pagination__total'],
    'size-separator-margin': [3, 7, '', '.wd-pagination__separator']
  }
)
