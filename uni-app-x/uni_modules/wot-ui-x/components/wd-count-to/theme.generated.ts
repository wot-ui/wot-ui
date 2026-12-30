// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const countToTheme = decodeThemeRoles('count-to-', '.wd-count-to--', ['count-to.separator', 'count-to.main'], ['font-size', 'line-height'], {
  'separator-text-font-size': [0, 0, '', '.wd-count-to__separator-text'],
  'separator-text-line-height': [0, 1, '', '.wd-count-to__separator-text'],
  'text-font-size': [1, 0, '', '.wd-count-to__main-text'],
  'text-line-height': [1, 1, '', '.wd-count-to__main-text']
})
