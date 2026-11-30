// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const indexAnchorTheme = {
  'root-color': { token: 'index-anchor-color', consumer: 'index-anchor.root', property: 'color', selector: '.wd-index-anchor' },
  'root-font-size': { token: 'index-anchor-font-size', consumer: 'index-anchor.root', property: 'font-size', selector: '.wd-index-anchor' },
  'text-color': { token: 'index-anchor-color', consumer: 'index-anchor.text', property: 'color', selector: '.wd-index-anchor__text' },
  'text-font-size': { token: 'index-anchor-font-size', consumer: 'index-anchor.text', property: 'font-size', selector: '.wd-index-anchor__text' }
} as const satisfies ThemeRoleMap
