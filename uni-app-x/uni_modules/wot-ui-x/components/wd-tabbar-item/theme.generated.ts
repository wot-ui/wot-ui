// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tabbarItemTheme = {
  'icon-size-font-size': {
    token: 'tabbar-item-icon-size',
    consumer: 'tabbar-item.icon',
    property: 'font-size',
    selector: '.wd-tabbar-item__icon-size-probe'
  },
  'title-color-active': {
    token: 'tabbar-item-color-active',
    consumer: 'tabbar-item.title',
    property: 'color',
    selector: '.wd-tabbar-item__body-title--color-active'
  },
  'title-color-inactive': {
    token: 'tabbar-item-color-inactive',
    consumer: 'tabbar-item.title',
    property: 'color',
    selector: '.wd-tabbar-item__body-title--color-inactive'
  },
  'title-font-size': {
    token: 'tabbar-item-title-font-size',
    consumer: 'tabbar-item.title',
    property: 'font-size',
    selector: '.wd-tabbar-item__body-title'
  },
  'title-line-height': {
    token: 'tabbar-item-title-line-height',
    consumer: 'tabbar-item.title',
    property: 'line-height',
    selector: '.wd-tabbar-item__body-title'
  }
} as const satisfies ThemeRoleMap
