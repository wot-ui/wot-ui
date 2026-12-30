// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const tableTheme = decodeThemeRoles(
  'table-',
  '.wd-table--',
  ['table.header', 'table.header-text', 'table.index-text', 'table.header-shadow'],
  ['border-color', 'color', 'font-size', 'background-image'],
  {
    'border-color': [0, 0, '', '.wd-table__header-cell'],
    'header-text-color': [1, 1, 'table-color', '.wd-table__header-text'],
    'header-text-font-size': [1, 2, 'table-cell-font-size', '.wd-table__header-text'],
    'index-text-color': [2, 1, 'table-color', '.wd-table__index-text'],
    'index-text-font-size': [2, 2, 'table-cell-font-size', '.wd-table__index-text'],
    'shadow-gradient': [3, 3, '', '.wd-table__cell-shadow--header']
  }
)
