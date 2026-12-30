// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const tabbarItemTheme = decodeThemeRoles(
  'tabbar-item-',
  '.wd-tabbar-item--',
  ['tabbar-item.icon', 'tabbar-item.title'],
  ['font-size', 'color', 'line-height'],
  {
    'icon-size-font-size': [0, 0, 'tabbar-item-icon-size', '.wd-tabbar-item__icon-size-probe'],
    'title-color-active': [1, 1, 'tabbar-item-color-active', '.wd-tabbar-item__body-title--color-active'],
    'title-color-inactive': [1, 1, 'tabbar-item-color-inactive', '.wd-tabbar-item__body-title--color-inactive'],
    'title-font-size': [1, 0, '', '.wd-tabbar-item__body-title'],
    'title-line-height': [1, 2, '', '.wd-tabbar-item__body-title']
  }
)
