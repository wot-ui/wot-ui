// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const navbarTheme = {
  'bar-z-index': { token: 'navbar-z-index', consumer: 'navbar.bar', property: 'z-index', selector: '.wd-navbar--fixed' },
  'desc-color': { token: 'navbar-desc-color', consumer: 'navbar.side', property: 'color', selector: '.wd-navbar__text' },
  'desc-font-size': { token: 'navbar-desc-font-size', consumer: 'navbar.side', property: 'font-size', selector: '.wd-navbar__text' },
  'title-color': { token: 'navbar-color', consumer: 'navbar.title', property: 'color', selector: '.wd-navbar__title-text' },
  'title-font-size': { token: 'navbar-title-font-size', consumer: 'navbar.title', property: 'font-size', selector: '.wd-navbar__title-text' },
  'title-font-weight': { token: 'navbar-title-font-weight', consumer: 'navbar.title', property: 'font-weight', selector: '.wd-navbar__title-text' }
} as const satisfies ThemeRoleMap
