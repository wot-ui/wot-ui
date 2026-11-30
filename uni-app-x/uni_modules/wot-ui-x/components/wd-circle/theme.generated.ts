// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const circleTheme = {
  'text-font-size': { token: 'circle-text-font-size', consumer: 'circle.text', property: 'font-size', selector: '.wd-circle__text' },
  'text-line-height': { token: 'circle-text-line-height', consumer: 'circle.text', property: 'line-height', selector: '.wd-circle__text' }
} as const satisfies ThemeRoleMap
