// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const navbarCapsuleTheme = decodeThemeRoles(
  'navbar-capsule-',
  '.wd-navbar-capsule--',
  ['navbar-capsule.border', 'navbar-capsule.root', 'navbar-capsule.separator'],
  ['border-color', 'border-radius', 'border-width', 'height', 'background-color', 'width'],
  {
    'border-color': [0, 0, '', '.wd-navbar-capsule__border'],
    'border-radius': [0, 1, 'navbar-capsule-radius', '.wd-navbar-capsule__border'],
    'border-width': [0, 2, '', '.wd-navbar-capsule__border'],
    height: [1, 3, '', '.wd-navbar-capsule'],
    radius: [1, 1, '', '.wd-navbar-capsule'],
    'separator-color': [2, 4, 'navbar-capsule-sperator-color', '.wd-navbar-capsule__separator'],
    'separator-height': [2, 3, 'navbar-capsule-sperator-height', '.wd-navbar-capsule__separator'],
    'separator-width': [2, 5, 'navbar-capsule-sperator-width', '.wd-navbar-capsule__separator'],
    width: [1, 5, '', '.wd-navbar-capsule']
  }
)
