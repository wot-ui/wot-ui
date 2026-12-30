// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const navbarTheme = decodeThemeRoles(
  'navbar-',
  '.wd-navbar--',
  ['navbar.bar', 'navbar.side', 'navbar.title'],
  ['z-index', 'color', 'font-size', 'font-weight'],
  {
    'bar-z-index': [0, 0, 'navbar-z-index', '.wd-navbar--fixed'],
    'desc-color': [1, 1, '', '.wd-navbar__text'],
    'desc-font-size': [1, 2, '', '.wd-navbar__text'],
    'title-color': [2, 1, 'navbar-color', '.wd-navbar__title-text'],
    'title-font-size': [2, 2, '', '.wd-navbar__title-text'],
    'title-font-weight': [2, 3, '', '.wd-navbar__title-text']
  }
)
