// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const avatarTheme = decodeThemeRoles(
  'avatar-',
  '.wd-avatar--',
  ['avatar.root', 'avatar.text', 'avatar.icon'],
  ['background-color', 'border-radius', 'color', 'font-size', 'font-weight', 'line-height'],
  {
    bg: [0, 0],
    'border-radius': [0, 1],
    'border-radius-full': [0, 1],
    color: [1, 2, '', '.wd-avatar__text--color'],
    'font-size': [1, 3, '', '.wd-avatar__text--font-size'],
    'font-size-large': [1, 3, '', '.wd-avatar__text--font-size-large'],
    'font-size-medium': [1, 3, '', '.wd-avatar__text--font-size-medium'],
    'font-size-small': [1, 3, '', '.wd-avatar__text--font-size-small'],
    'font-weight': [1, 4, '', '.wd-avatar__text--font-weight'],
    'icon-color': [2, 2, '', '.wd-avatar__icon-probe'],
    'line-height': [1, 5, '', '.wd-avatar__text--line-height'],
    'line-height-large': [1, 5, '', '.wd-avatar__text--line-height-large'],
    'line-height-medium': [1, 5, '', '.wd-avatar__text--line-height-medium'],
    'line-height-small': [1, 5, '', '.wd-avatar__text--line-height-small']
  }
)
