// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const toastTheme = {
  bg: { token: 'toast-bg', consumer: 'toast.root', property: 'background-color', selector: '.wd-toast--bg' },
  'border-radius': { token: 'toast-border-radius', consumer: 'toast.root', property: 'border-radius', selector: '.wd-toast--border-radius' },
  color: { token: 'toast-color', consumer: 'toast.root', property: 'color', selector: '.wd-toast--color' },
  'font-size': { token: 'toast-font-size', consumer: 'toast.root', property: 'font-size', selector: '.wd-toast--font-size' },
  'icon-margin-bottom': {
    token: 'toast-icon-margin-bottom',
    consumer: 'toast.icon',
    property: 'margin-bottom',
    selector: '.wd-toast__icon--margin-bottom'
  },
  'line-height': { token: 'toast-line-height', consumer: 'toast.msg', property: 'line-height', selector: '.wd-toast__msg--line-height' },
  'loading-padding': { token: 'toast-loading-padding', consumer: 'toast.root', property: 'padding', selector: '.wd-toast--loading-padding' },
  'max-width': { token: 'toast-max-width', consumer: 'toast.root', property: 'max-width', selector: '.wd-toast--max-width' },
  'msg-color': { token: 'toast-color', consumer: 'toast.msg', property: 'color', selector: '.wd-toast__msg--color' },
  'msg-font-size': { token: 'toast-font-size', consumer: 'toast.msg', property: 'font-size', selector: '.wd-toast__msg--font-size' },
  'msg-margin-left': { token: 'toast-msg-margin-left', consumer: 'toast.msg', property: 'margin-left', selector: '.wd-toast__msg--margin-left' },
  padding: { token: 'toast-padding', consumer: 'toast.root', property: 'padding', selector: '.wd-toast--padding' }
} as const satisfies ThemeRoleMap
