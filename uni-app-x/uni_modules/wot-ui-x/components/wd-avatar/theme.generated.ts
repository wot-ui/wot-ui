// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const avatarTheme = {
  bg: { token: 'avatar-bg', consumer: 'avatar.root', property: 'background-color', selector: '.wd-avatar--bg' },
  'border-radius': { token: 'avatar-border-radius', consumer: 'avatar.root', property: 'border-radius', selector: '.wd-avatar--border-radius' },
  'border-radius-full': {
    token: 'avatar-border-radius-full',
    consumer: 'avatar.root',
    property: 'border-radius',
    selector: '.wd-avatar--border-radius-full'
  },
  color: { token: 'avatar-color', consumer: 'avatar.text', property: 'color', selector: '.wd-avatar__text--color' },
  'font-size': { token: 'avatar-font-size', consumer: 'avatar.text', property: 'font-size', selector: '.wd-avatar__text--font-size' },
  'font-size-large': {
    token: 'avatar-font-size-large',
    consumer: 'avatar.text',
    property: 'font-size',
    selector: '.wd-avatar__text--font-size-large'
  },
  'font-size-medium': {
    token: 'avatar-font-size-medium',
    consumer: 'avatar.text',
    property: 'font-size',
    selector: '.wd-avatar__text--font-size-medium'
  },
  'font-size-small': {
    token: 'avatar-font-size-small',
    consumer: 'avatar.text',
    property: 'font-size',
    selector: '.wd-avatar__text--font-size-small'
  },
  'font-weight': { token: 'avatar-font-weight', consumer: 'avatar.text', property: 'font-weight', selector: '.wd-avatar__text--font-weight' },
  'icon-color': { token: 'avatar-icon-color', consumer: 'avatar.icon', property: 'color', selector: '.wd-avatar__icon-probe' },
  'line-height': { token: 'avatar-line-height', consumer: 'avatar.text', property: 'line-height', selector: '.wd-avatar__text--line-height' },
  'line-height-large': {
    token: 'avatar-line-height-large',
    consumer: 'avatar.text',
    property: 'line-height',
    selector: '.wd-avatar__text--line-height-large'
  },
  'line-height-medium': {
    token: 'avatar-line-height-medium',
    consumer: 'avatar.text',
    property: 'line-height',
    selector: '.wd-avatar__text--line-height-medium'
  },
  'line-height-small': {
    token: 'avatar-line-height-small',
    consumer: 'avatar.text',
    property: 'line-height',
    selector: '.wd-avatar__text--line-height-small'
  }
} as const satisfies ThemeRoleMap
