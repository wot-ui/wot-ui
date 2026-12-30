// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const notifyTheme = decodeThemeRoles(
  'notify-',
  '.wd-notify--',
  ['notify.close', 'notify.root', 'notify.prefix', 'notify.text'],
  ['margin-left', 'background-color', 'color', 'margin-right', 'border-radius', 'box-shadow', 'font-size', 'line-height', 'padding'],
  {
    'close-spacing': [0, 0, 'notify-icon-spacing', '.wd-notify__close--margin-left'],
    'danger-bg': [1, 1],
    'danger-color': [1, 2],
    'floating-bg': [1, 1],
    'floating-color': [1, 2],
    'floating-margin-left': [1, 0, 'notify-floating-margin-horizontal'],
    'floating-margin-right': [1, 3, 'notify-floating-margin-horizontal'],
    'floating-radius': [1, 4],
    'floating-shadow': [1, 5],
    'font-size': [1, 6],
    'line-height': [1, 7],
    padding: [1, 8],
    'prefix-spacing': [2, 3, 'notify-icon-spacing', '.wd-notify__prefix--margin-right'],
    'primary-bg': [1, 1],
    'primary-color': [1, 2],
    'success-bg': [1, 1],
    'success-color': [1, 2],
    'text-color': [1, 2],
    'text-danger-color': [3, 2, 'notify-danger-color', '.wd-notify__text--danger-color'],
    'text-floating-color': [3, 2, 'notify-floating-color', '.wd-notify__text--floating-color'],
    'text-font-size': [3, 6, 'notify-font-size', '.wd-notify__text--font-size'],
    'text-line-height': [3, 7, 'notify-line-height', '.wd-notify__text--line-height'],
    'text-primary-color': [3, 2, 'notify-primary-color', '.wd-notify__text--primary-color'],
    'text-success-color': [3, 2, 'notify-success-color', '.wd-notify__text--success-color'],
    'text-text-color': [3, 2, 'notify-text-color', '.wd-notify__text--text-color'],
    'text-warning-color': [3, 2, 'notify-warning-color', '.wd-notify__text--warning-color'],
    'warning-bg': [1, 1],
    'warning-color': [1, 2]
  }
)
