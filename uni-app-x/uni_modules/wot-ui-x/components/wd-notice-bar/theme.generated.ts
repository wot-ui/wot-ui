// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const noticeBarTheme = decodeThemeRoles(
  'notice-bar-',
  '.wd-notice-bar--',
  ['notice-bar.root', 'notice-bar.prefix', 'notice-bar.row', 'notice-bar.suffix', 'notice-bar.text', 'notice-bar.wrap'],
  ['background-color', 'color', 'font-size', 'line-height', 'padding', 'margin-right', 'border-radius', 'height', 'margin-left'],
  {
    'danger-bg': [0, 0],
    'danger-color': [0, 1],
    'font-size': [0, 2, '', '.wd-notice-bar'],
    'info-bg': [0, 0],
    'info-color': [0, 1],
    'line-height': [0, 3, '', '.wd-notice-bar'],
    padding: [0, 4, '', '.wd-notice-bar'],
    'prefix-margin-right': [1, 5, '', '.wd-notice-bar__prefix'],
    'prefix-size': [1, 2, '', '.wd-notice-bar__prefix-size-probe'],
    radius: [0, 6, '', '.wd-notice-bar'],
    'row-height': [2, 7, 'notice-bar-line-height', '.wd-notice-bar__row'],
    'suffix-margin-left': [3, 8, '', '.wd-notice-bar__suffix'],
    'suffix-size': [3, 2, '', '.wd-notice-bar__suffix-size-probe'],
    'text-danger-color': [4, 1, 'notice-bar-danger-color', '.wd-notice-bar__text--danger-color'],
    'text-font-size': [4, 2, 'notice-bar-font-size', '.wd-notice-bar__text'],
    'text-info-color': [4, 1, 'notice-bar-info-color', '.wd-notice-bar__text--info-color'],
    'text-line-height': [4, 3, 'notice-bar-line-height', '.wd-notice-bar__text'],
    'text-warning-color': [4, 1, 'notice-bar-warning-color', '.wd-notice-bar__text--warning-color'],
    'warning-bg': [0, 0],
    'warning-color': [0, 1],
    'wrap-height': [5, 7, 'notice-bar-line-height', '.wd-notice-bar__wrap']
  }
)
