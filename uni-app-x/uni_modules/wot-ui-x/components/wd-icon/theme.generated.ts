// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const iconTheme = decodeThemeRoles('icon-', '.wd-icon--', ['icon.root'], ['font-size', 'line-height', 'height', 'width'], {
  'glyph-font-size': [0, 0, 'icon-font-size', '.wd-icon__glyph--size'],
  'glyph-line-height': [0, 1, 'icon-font-size', '.wd-icon__glyph--size'],
  'image-height': [0, 2, 'icon-font-size', '.wd-icon__image--size'],
  'image-width': [0, 3, 'icon-font-size', '.wd-icon__image--size'],
  'size-height': [0, 2, 'icon-font-size', '.wd-icon--size'],
  'size-width': [0, 3, 'icon-font-size', '.wd-icon--size']
})
