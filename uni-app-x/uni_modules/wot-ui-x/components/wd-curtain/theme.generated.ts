// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const curtainTheme = decodeThemeRoles('curtain-', '.wd-curtain--', ['curtain.image', 'curtain.inset'], ['border-radius', 'right', 'top'], {
  'content-radius': [0, 0, '', '.wd-curtain__image--radius'],
  'inset-right': [1, 1, 'curtain-content-close-inset', '.wd-curtain__inset--offset'],
  'inset-top': [1, 2, 'curtain-content-close-inset', '.wd-curtain__inset--offset']
})
