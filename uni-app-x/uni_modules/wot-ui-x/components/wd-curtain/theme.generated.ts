// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const curtainTheme = {
  'content-radius': { token: 'curtain-content-radius', consumer: 'curtain.image', property: 'border-radius', selector: '.wd-curtain__image--radius' },
  'inset-right': { token: 'curtain-content-close-inset', consumer: 'curtain.inset', property: 'right', selector: '.wd-curtain__inset--offset' },
  'inset-top': { token: 'curtain-content-close-inset', consumer: 'curtain.inset', property: 'top', selector: '.wd-curtain__inset--offset' }
} as const satisfies ThemeRoleMap
