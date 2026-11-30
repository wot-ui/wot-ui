// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tabbarTheme = {
  bg: { token: 'tabbar-bg', consumer: 'tabbar.root', property: 'background-color', selector: '.wd-tabbar' },
  height: { token: 'tabbar-height', consumer: 'tabbar.root', property: 'height', selector: '.wd-tabbar' },
  'round-margin-left': {
    token: 'tabbar-round-margin-horizontal',
    consumer: 'tabbar.root',
    property: 'margin-left',
    selector: '.wd-tabbar--round-margin-horizontal'
  },
  'round-margin-right': {
    token: 'tabbar-round-margin-horizontal',
    consumer: 'tabbar.root',
    property: 'margin-right',
    selector: '.wd-tabbar--round-margin-horizontal'
  },
  'round-radius': { token: 'tabbar-round-radius', consumer: 'tabbar.root', property: 'border-radius', selector: '.wd-tabbar--round-radius' },
  'round-shadow': { token: 'tabbar-round-shadow', consumer: 'tabbar.root', property: 'box-shadow', selector: '.wd-tabbar--round-shadow' },
  'z-index': { token: 'tabbar-z-index', consumer: 'tabbar.root', property: 'z-index', selector: '.wd-tabbar' }
} as const satisfies ThemeRoleMap
