// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const cellGroupTheme = {
  bg: { token: 'cell-group-bg', consumer: 'cell-group.root', property: 'background-color', selector: '.wd-cell-group' },
  'insert-radius': { token: 'cell-group-insert-radius', consumer: 'cell-group.root', property: 'border-radius', selector: '.wd-cell-group--insert' },
  padding: { token: 'cell-group-padding', consumer: 'cell-group.title', property: 'padding', selector: '.wd-cell-group__title' },
  'title-color': { token: 'cell-group-title-color', consumer: 'cell-group.title', property: 'color', selector: '.wd-cell-group__title' },
  'title-font-size': { token: 'cell-group-title-font-size', consumer: 'cell-group.title', property: 'font-size', selector: '.wd-cell-group__title' },
  'title-font-weight': { token: 'cell-group-font-weight', consumer: 'cell-group.title', property: 'font-weight', selector: '.wd-cell-group__title' },
  'title-text-color': { token: 'cell-group-title-color', consumer: 'cell-group.title', property: 'color', selector: '.wd-cell-group__title-text' },
  'title-text-font-size': {
    token: 'cell-group-title-font-size',
    consumer: 'cell-group.title',
    property: 'font-size',
    selector: '.wd-cell-group__title-text'
  },
  'title-text-font-weight': {
    token: 'cell-group-font-weight',
    consumer: 'cell-group.title',
    property: 'font-weight',
    selector: '.wd-cell-group__title-text'
  },
  'value-color': { token: 'cell-group-value-color', consumer: 'cell-group.value', property: 'color', selector: '.wd-cell-group__value-text' },
  'value-font-size': {
    token: 'cell-group-value-font-size',
    consumer: 'cell-group.value',
    property: 'font-size',
    selector: '.wd-cell-group__value-text'
  }
} as const satisfies ThemeRoleMap
