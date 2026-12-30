// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const tabbarTheme = decodeThemeRoles(
  'tabbar-',
  '.wd-tabbar--',
  ['tabbar.root'],
  ['background-color', 'height', 'margin-left', 'margin-right', 'border-radius', 'box-shadow', 'z-index'],
  {
    bg: [0, 0, '', '.wd-tabbar'],
    height: [0, 1, '', '.wd-tabbar'],
    'round-margin-left': [0, 2, 'tabbar-round-margin-horizontal', '.wd-tabbar--round-margin-horizontal'],
    'round-margin-right': [0, 3, 'tabbar-round-margin-horizontal', '.wd-tabbar--round-margin-horizontal'],
    'round-radius': [0, 4],
    'round-shadow': [0, 5],
    'z-index': [0, 6, '', '.wd-tabbar']
  }
)
