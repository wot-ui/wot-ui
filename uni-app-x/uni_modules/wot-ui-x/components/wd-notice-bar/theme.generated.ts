// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const noticeBarTheme = {
  'danger-bg': { token: 'notice-bar-danger-bg', consumer: 'notice-bar.root', property: 'background-color', selector: '.wd-notice-bar--danger-bg' },
  'danger-color': { token: 'notice-bar-danger-color', consumer: 'notice-bar.root', property: 'color', selector: '.wd-notice-bar--danger-color' },
  'font-size': { token: 'notice-bar-font-size', consumer: 'notice-bar.root', property: 'font-size', selector: '.wd-notice-bar' },
  'info-bg': { token: 'notice-bar-info-bg', consumer: 'notice-bar.root', property: 'background-color', selector: '.wd-notice-bar--info-bg' },
  'info-color': { token: 'notice-bar-info-color', consumer: 'notice-bar.root', property: 'color', selector: '.wd-notice-bar--info-color' },
  'line-height': { token: 'notice-bar-line-height', consumer: 'notice-bar.root', property: 'line-height', selector: '.wd-notice-bar' },
  padding: { token: 'notice-bar-padding', consumer: 'notice-bar.root', property: 'padding', selector: '.wd-notice-bar' },
  'prefix-margin-right': {
    token: 'notice-bar-prefix-margin-right',
    consumer: 'notice-bar.prefix',
    property: 'margin-right',
    selector: '.wd-notice-bar__prefix'
  },
  'prefix-size': {
    token: 'notice-bar-prefix-size',
    consumer: 'notice-bar.prefix',
    property: 'font-size',
    selector: '.wd-notice-bar__prefix-size-probe'
  },
  radius: { token: 'notice-bar-radius', consumer: 'notice-bar.root', property: 'border-radius', selector: '.wd-notice-bar' },
  'row-height': { token: 'notice-bar-line-height', consumer: 'notice-bar.row', property: 'height', selector: '.wd-notice-bar__row' },
  'suffix-margin-left': {
    token: 'notice-bar-suffix-margin-left',
    consumer: 'notice-bar.suffix',
    property: 'margin-left',
    selector: '.wd-notice-bar__suffix'
  },
  'suffix-size': {
    token: 'notice-bar-suffix-size',
    consumer: 'notice-bar.suffix',
    property: 'font-size',
    selector: '.wd-notice-bar__suffix-size-probe'
  },
  'text-danger-color': {
    token: 'notice-bar-danger-color',
    consumer: 'notice-bar.text',
    property: 'color',
    selector: '.wd-notice-bar__text--danger-color'
  },
  'text-font-size': { token: 'notice-bar-font-size', consumer: 'notice-bar.text', property: 'font-size', selector: '.wd-notice-bar__text' },
  'text-info-color': { token: 'notice-bar-info-color', consumer: 'notice-bar.text', property: 'color', selector: '.wd-notice-bar__text--info-color' },
  'text-line-height': { token: 'notice-bar-line-height', consumer: 'notice-bar.text', property: 'line-height', selector: '.wd-notice-bar__text' },
  'text-warning-color': {
    token: 'notice-bar-warning-color',
    consumer: 'notice-bar.text',
    property: 'color',
    selector: '.wd-notice-bar__text--warning-color'
  },
  'warning-bg': { token: 'notice-bar-warning-bg', consumer: 'notice-bar.root', property: 'background-color', selector: '.wd-notice-bar--warning-bg' },
  'warning-color': { token: 'notice-bar-warning-color', consumer: 'notice-bar.root', property: 'color', selector: '.wd-notice-bar--warning-color' },
  'wrap-height': { token: 'notice-bar-line-height', consumer: 'notice-bar.wrap', property: 'height', selector: '.wd-notice-bar__wrap' }
} as const satisfies ThemeRoleMap
