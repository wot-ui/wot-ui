// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const badgeTheme = {
  'border-color': { token: 'badge-border-color', consumer: 'badge.content', property: 'border-color', selector: '.wd-badge__content--border' },
  'border-radius': { token: 'badge-border-radius', consumer: 'badge.content', property: 'border-radius', selector: '.wd-badge__content' },
  'bubble-border-radius': {
    token: 'badge-bubble-border-radius',
    consumer: 'badge.content',
    property: 'border-radius',
    selector: '.wd-badge__content--bubble-border-radius'
  },
  color: { token: 'badge-color', consumer: 'badge.text', property: 'color', selector: '.wd-badge__text--color' },
  'danger-bg': { token: 'badge-danger-bg', consumer: 'badge.content', property: 'background-color', selector: '.wd-badge__content--danger-bg' },
  'dot-height': { token: 'badge-dot-size', consumer: 'badge.content', property: 'height', selector: '.wd-badge__content--dot' },
  'dot-min-width': { token: 'badge-dot-size', consumer: 'badge.content', property: 'min-width', selector: '.wd-badge__content--dot' },
  'dot-width': { token: 'badge-dot-size', consumer: 'badge.content', property: 'width', selector: '.wd-badge__content--dot' },
  'font-size': { token: 'badge-font-size', consumer: 'badge.text', property: 'font-size', selector: '.wd-badge__text' },
  'font-weight': { token: 'badge-font-weight', consumer: 'badge.text', property: 'font-weight', selector: '.wd-badge__text' },
  height: { token: 'badge-height', consumer: 'badge.content', property: 'height', selector: '.wd-badge__content' },
  'info-bg': { token: 'badge-info-bg', consumer: 'badge.content', property: 'background-color', selector: '.wd-badge__content--info-bg' },
  'info-color': { token: 'badge-info-color', consumer: 'badge.text', property: 'color', selector: '.wd-badge__text--info-color' },
  'line-height': { token: 'badge-line-height', consumer: 'badge.text', property: 'line-height', selector: '.wd-badge__text' },
  'min-width': { token: 'badge-min-width', consumer: 'badge.content', property: 'min-width', selector: '.wd-badge__content' },
  padding: { token: 'badge-padding', consumer: 'badge.content', property: 'padding', selector: '.wd-badge__content' },
  'primary-bg': { token: 'badge-primary-bg', consumer: 'badge.content', property: 'background-color', selector: '.wd-badge__content--primary-bg' },
  'square-border-radius': {
    token: 'badge-square-border-radius',
    consumer: 'badge.content',
    property: 'border-radius',
    selector: '.wd-badge__content--square-border-radius'
  },
  'success-bg': { token: 'badge-success-bg', consumer: 'badge.content', property: 'background-color', selector: '.wd-badge__content--success-bg' },
  transform: { token: 'badge-transform', consumer: 'badge.content', property: 'transform', selector: '.wd-badge__content--wrapped' },
  'warning-bg': { token: 'badge-warning-bg', consumer: 'badge.content', property: 'background-color', selector: '.wd-badge__content--warning-bg' }
} as const satisfies ThemeRoleMap
