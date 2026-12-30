// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const toastTheme = decodeThemeRoles(
  'toast-',
  '.wd-toast--',
  ['toast.root', 'toast.icon', 'toast.msg'],
  ['background-color', 'border-radius', 'color', 'font-size', 'margin-bottom', 'line-height', 'padding', 'max-width', 'margin-left'],
  {
    bg: [0, 0],
    'border-radius': [0, 1],
    color: [0, 2],
    'font-size': [0, 3],
    'icon-margin-bottom': [1, 4, '', '.wd-toast__icon--margin-bottom'],
    'line-height': [2, 5, '', '.wd-toast__msg--line-height'],
    'loading-padding': [0, 6],
    'max-width': [0, 7],
    'msg-color': [2, 2, 'toast-color', '.wd-toast__msg--color'],
    'msg-font-size': [2, 3, 'toast-font-size', '.wd-toast__msg--font-size'],
    'msg-margin-left': [2, 8, '', '.wd-toast__msg--margin-left'],
    padding: [0, 6]
  }
)
