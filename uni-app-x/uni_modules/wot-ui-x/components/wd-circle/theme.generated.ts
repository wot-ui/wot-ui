// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const circleTheme = decodeThemeRoles('circle-', '.wd-circle--', ['circle.text'], ['font-size', 'line-height'], {
  'text-font-size': [0, 0, '', '.wd-circle__text'],
  'text-line-height': [0, 1, '', '.wd-circle__text']
})
