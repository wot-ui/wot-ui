// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const cellGroupTheme = decodeThemeRoles(
  'cell-group-',
  '.wd-cell-group--',
  ['cell-group.root', 'cell-group.title', 'cell-group.value'],
  ['background-color', 'border-radius', 'padding', 'color', 'font-size', 'font-weight'],
  {
    bg: [0, 0, '', '.wd-cell-group'],
    'insert-radius': [0, 1, '', '.wd-cell-group--insert'],
    padding: [1, 2, '', '.wd-cell-group__title'],
    'title-color': [1, 3, '', '.wd-cell-group__title'],
    'title-font-size': [1, 4, '', '.wd-cell-group__title'],
    'title-font-weight': [1, 5, 'cell-group-font-weight', '.wd-cell-group__title'],
    'title-text-color': [1, 3, 'cell-group-title-color', '.wd-cell-group__title-text'],
    'title-text-font-size': [1, 4, 'cell-group-title-font-size', '.wd-cell-group__title-text'],
    'title-text-font-weight': [1, 5, 'cell-group-font-weight', '.wd-cell-group__title-text'],
    'value-color': [2, 3, '', '.wd-cell-group__value-text'],
    'value-font-size': [2, 4, '', '.wd-cell-group__value-text']
  }
)
