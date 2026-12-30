// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const emptyTheme = decodeThemeRoles(
  'empty-',
  '.wd-empty--',
  ['empty.icon', 'empty.root', 'empty.text'],
  ['color', 'font-size', 'padding-bottom', 'font-weight', 'line-height', 'margin-top'],
  {
    'icon-color': [0, 0, '', '.wd-empty__icon-probe'],
    'icon-font-size': [0, 1, 'empty-icon-size', '.wd-empty__icon-size-probe'],
    'padding-bottom': [1, 2, '', '.wd-empty'],
    'text-color': [2, 0, '', '.wd-empty__text-content'],
    'text-font-size': [2, 1, '', '.wd-empty__text-content'],
    'text-font-weight': [2, 3, '', '.wd-empty__text-content'],
    'text-line-height': [2, 4, '', '.wd-empty__text-content'],
    'text-margin-top': [2, 5, '', '.wd-empty__text']
  }
)
