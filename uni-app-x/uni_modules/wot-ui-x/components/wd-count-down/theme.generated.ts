// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const countDownTheme = {
  'root-color': { token: 'count-down-text-color', consumer: 'count-down.root', property: 'color', selector: '.wd-count-down' },
  'root-font-size': { token: 'count-down-font-size', consumer: 'count-down.root', property: 'font-size', selector: '.wd-count-down' },
  'root-line-height': { token: 'count-down-line-height', consumer: 'count-down.root', property: 'line-height', selector: '.wd-count-down' },
  'text-color': { token: 'count-down-text-color', consumer: 'count-down.text', property: 'color', selector: '.wd-count-down__text' },
  'text-font-size': { token: 'count-down-font-size', consumer: 'count-down.text', property: 'font-size', selector: '.wd-count-down__text' },
  'text-line-height': { token: 'count-down-line-height', consumer: 'count-down.text', property: 'line-height', selector: '.wd-count-down__text' }
} as const satisfies ThemeRoleMap
