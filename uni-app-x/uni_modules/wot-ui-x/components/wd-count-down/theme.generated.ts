// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const countDownTheme = decodeThemeRoles(
  'count-down-',
  '.wd-count-down--',
  ['count-down.root', 'count-down.text'],
  ['color', 'font-size', 'line-height'],
  {
    'root-color': [0, 0, 'count-down-text-color', '.wd-count-down'],
    'root-font-size': [0, 1, 'count-down-font-size', '.wd-count-down'],
    'root-line-height': [0, 2, 'count-down-line-height', '.wd-count-down'],
    'text-color': [1, 0, '', '.wd-count-down__text'],
    'text-font-size': [1, 1, 'count-down-font-size', '.wd-count-down__text'],
    'text-line-height': [1, 2, 'count-down-line-height', '.wd-count-down__text']
  }
)
