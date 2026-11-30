// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tableTheme = {
  'border-color': { token: 'table-border-color', consumer: 'table.header', property: 'border-color', selector: '.wd-table__header-cell' },
  'header-text-color': { token: 'table-color', consumer: 'table.header-text', property: 'color', selector: '.wd-table__header-text' },
  'header-text-font-size': {
    token: 'table-cell-font-size',
    consumer: 'table.header-text',
    property: 'font-size',
    selector: '.wd-table__header-text'
  },
  'index-text-color': { token: 'table-color', consumer: 'table.index-text', property: 'color', selector: '.wd-table__index-text' },
  'index-text-font-size': { token: 'table-cell-font-size', consumer: 'table.index-text', property: 'font-size', selector: '.wd-table__index-text' },
  'shadow-gradient': {
    token: 'table-shadow-gradient',
    consumer: 'table.header-shadow',
    property: 'background-image',
    selector: '.wd-table__cell-shadow--header'
  }
} as const satisfies ThemeRoleMap
