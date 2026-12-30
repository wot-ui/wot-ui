// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const sidebarTheme = decodeThemeRoles(
  'sidebar-',
  '.wd-sidebar--',
  ['sidebar.root', 'sidebar.padding'],
  ['background-color', 'height', 'width'],
  {
    bg: [0, 0, '', '.wd-sidebar'],
    height: [0, 1, '', '.wd-sidebar'],
    'padding-bg': [1, 0, '', '.wd-sidebar__padding'],
    width: [0, 2, '', '.wd-sidebar']
  }
)
