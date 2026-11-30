// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const countToTheme = {
  'separator-text-font-size': {
    token: 'count-to-separator-text-font-size',
    consumer: 'count-to.separator',
    property: 'font-size',
    selector: '.wd-count-to__separator-text'
  },
  'separator-text-line-height': {
    token: 'count-to-separator-text-line-height',
    consumer: 'count-to.separator',
    property: 'line-height',
    selector: '.wd-count-to__separator-text'
  },
  'text-font-size': { token: 'count-to-text-font-size', consumer: 'count-to.main', property: 'font-size', selector: '.wd-count-to__main-text' },
  'text-line-height': { token: 'count-to-text-line-height', consumer: 'count-to.main', property: 'line-height', selector: '.wd-count-to__main-text' }
} as const satisfies ThemeRoleMap
