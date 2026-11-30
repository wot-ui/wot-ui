// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const iconTheme = {
  'glyph-font-size': { token: 'icon-font-size', consumer: 'icon.root', property: 'font-size', selector: '.wd-icon__glyph--size' },
  'glyph-line-height': { token: 'icon-font-size', consumer: 'icon.root', property: 'line-height', selector: '.wd-icon__glyph--size' },
  'image-height': { token: 'icon-font-size', consumer: 'icon.root', property: 'height', selector: '.wd-icon__image--size' },
  'image-width': { token: 'icon-font-size', consumer: 'icon.root', property: 'width', selector: '.wd-icon__image--size' },
  'size-height': { token: 'icon-font-size', consumer: 'icon.root', property: 'height', selector: '.wd-icon--size' },
  'size-width': { token: 'icon-font-size', consumer: 'icon.root', property: 'width', selector: '.wd-icon--size' }
} as const satisfies ThemeRoleMap
