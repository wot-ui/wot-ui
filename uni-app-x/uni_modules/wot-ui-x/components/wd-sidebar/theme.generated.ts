// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const sidebarTheme = {
  bg: { token: 'sidebar-bg', consumer: 'sidebar.root', property: 'background-color', selector: '.wd-sidebar' },
  height: { token: 'sidebar-height', consumer: 'sidebar.root', property: 'height', selector: '.wd-sidebar' },
  'padding-bg': { token: 'sidebar-padding-bg', consumer: 'sidebar.padding', property: 'background-color', selector: '.wd-sidebar__padding' },
  width: { token: 'sidebar-width', consumer: 'sidebar.root', property: 'width', selector: '.wd-sidebar' }
} as const satisfies ThemeRoleMap
