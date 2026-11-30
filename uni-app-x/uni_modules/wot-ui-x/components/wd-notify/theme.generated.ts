// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const notifyTheme = {
  'close-spacing': { token: 'notify-icon-spacing', consumer: 'notify.close', property: 'margin-left', selector: '.wd-notify__close--margin-left' },
  'danger-bg': { token: 'notify-danger-bg', consumer: 'notify.root', property: 'background-color', selector: '.wd-notify--danger-bg' },
  'danger-color': { token: 'notify-danger-color', consumer: 'notify.root', property: 'color', selector: '.wd-notify--danger-color' },
  'floating-bg': { token: 'notify-floating-bg', consumer: 'notify.root', property: 'background-color', selector: '.wd-notify--floating-bg' },
  'floating-color': { token: 'notify-floating-color', consumer: 'notify.root', property: 'color', selector: '.wd-notify--floating-color' },
  'floating-margin-left': {
    token: 'notify-floating-margin-horizontal',
    consumer: 'notify.root',
    property: 'margin-left',
    selector: '.wd-notify--floating-margin-left'
  },
  'floating-margin-right': {
    token: 'notify-floating-margin-horizontal',
    consumer: 'notify.root',
    property: 'margin-right',
    selector: '.wd-notify--floating-margin-right'
  },
  'floating-radius': { token: 'notify-floating-radius', consumer: 'notify.root', property: 'border-radius', selector: '.wd-notify--floating-radius' },
  'floating-shadow': { token: 'notify-floating-shadow', consumer: 'notify.root', property: 'box-shadow', selector: '.wd-notify--floating-shadow' },
  'font-size': { token: 'notify-font-size', consumer: 'notify.root', property: 'font-size', selector: '.wd-notify--font-size' },
  'line-height': { token: 'notify-line-height', consumer: 'notify.root', property: 'line-height', selector: '.wd-notify--line-height' },
  padding: { token: 'notify-padding', consumer: 'notify.root', property: 'padding', selector: '.wd-notify--padding' },
  'prefix-spacing': {
    token: 'notify-icon-spacing',
    consumer: 'notify.prefix',
    property: 'margin-right',
    selector: '.wd-notify__prefix--margin-right'
  },
  'primary-bg': { token: 'notify-primary-bg', consumer: 'notify.root', property: 'background-color', selector: '.wd-notify--primary-bg' },
  'primary-color': { token: 'notify-primary-color', consumer: 'notify.root', property: 'color', selector: '.wd-notify--primary-color' },
  'success-bg': { token: 'notify-success-bg', consumer: 'notify.root', property: 'background-color', selector: '.wd-notify--success-bg' },
  'success-color': { token: 'notify-success-color', consumer: 'notify.root', property: 'color', selector: '.wd-notify--success-color' },
  'text-color': { token: 'notify-text-color', consumer: 'notify.root', property: 'color', selector: '.wd-notify--text-color' },
  'text-danger-color': { token: 'notify-danger-color', consumer: 'notify.text', property: 'color', selector: '.wd-notify__text--danger-color' },
  'text-floating-color': { token: 'notify-floating-color', consumer: 'notify.text', property: 'color', selector: '.wd-notify__text--floating-color' },
  'text-font-size': { token: 'notify-font-size', consumer: 'notify.text', property: 'font-size', selector: '.wd-notify__text--font-size' },
  'text-line-height': { token: 'notify-line-height', consumer: 'notify.text', property: 'line-height', selector: '.wd-notify__text--line-height' },
  'text-primary-color': { token: 'notify-primary-color', consumer: 'notify.text', property: 'color', selector: '.wd-notify__text--primary-color' },
  'text-success-color': { token: 'notify-success-color', consumer: 'notify.text', property: 'color', selector: '.wd-notify__text--success-color' },
  'text-text-color': { token: 'notify-text-color', consumer: 'notify.text', property: 'color', selector: '.wd-notify__text--text-color' },
  'text-warning-color': { token: 'notify-warning-color', consumer: 'notify.text', property: 'color', selector: '.wd-notify__text--warning-color' },
  'warning-bg': { token: 'notify-warning-bg', consumer: 'notify.root', property: 'background-color', selector: '.wd-notify--warning-bg' },
  'warning-color': { token: 'notify-warning-color', consumer: 'notify.root', property: 'color', selector: '.wd-notify--warning-color' }
} as const satisfies ThemeRoleMap
