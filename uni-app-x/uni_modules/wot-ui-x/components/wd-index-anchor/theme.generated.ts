// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const indexAnchorTheme = decodeThemeRoles(
  'index-anchor-',
  '.wd-index-anchor--',
  ['index-anchor.root', 'index-anchor.text'],
  ['color', 'font-size'],
  {
    'root-color': [0, 0, 'index-anchor-color', '.wd-index-anchor'],
    'root-font-size': [0, 1, 'index-anchor-font-size', '.wd-index-anchor'],
    'text-color': [1, 0, 'index-anchor-color', '.wd-index-anchor__text'],
    'text-font-size': [1, 1, 'index-anchor-font-size', '.wd-index-anchor__text']
  }
)
