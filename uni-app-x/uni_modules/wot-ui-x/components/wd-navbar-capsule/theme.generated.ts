// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const navbarCapsuleTheme = {
  'border-color': {
    token: 'navbar-capsule-border-color',
    consumer: 'navbar-capsule.border',
    property: 'border-color',
    selector: '.wd-navbar-capsule__border'
  },
  'border-radius': {
    token: 'navbar-capsule-radius',
    consumer: 'navbar-capsule.border',
    property: 'border-radius',
    selector: '.wd-navbar-capsule__border'
  },
  'border-width': {
    token: 'navbar-capsule-border-width',
    consumer: 'navbar-capsule.border',
    property: 'border-width',
    selector: '.wd-navbar-capsule__border'
  },
  height: { token: 'navbar-capsule-height', consumer: 'navbar-capsule.root', property: 'height', selector: '.wd-navbar-capsule' },
  radius: { token: 'navbar-capsule-radius', consumer: 'navbar-capsule.root', property: 'border-radius', selector: '.wd-navbar-capsule' },
  'separator-color': {
    token: 'navbar-capsule-sperator-color',
    consumer: 'navbar-capsule.separator',
    property: 'background-color',
    selector: '.wd-navbar-capsule__separator'
  },
  'separator-height': {
    token: 'navbar-capsule-sperator-height',
    consumer: 'navbar-capsule.separator',
    property: 'height',
    selector: '.wd-navbar-capsule__separator'
  },
  'separator-width': {
    token: 'navbar-capsule-sperator-width',
    consumer: 'navbar-capsule.separator',
    property: 'width',
    selector: '.wd-navbar-capsule__separator'
  },
  width: { token: 'navbar-capsule-width', consumer: 'navbar-capsule.root', property: 'width', selector: '.wd-navbar-capsule' }
} as const satisfies ThemeRoleMap
