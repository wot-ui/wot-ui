// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const overlayTheme = {
  bg: { token: 'overlay-bg', consumer: 'overlay.root', property: 'background-color', selector: '.wd-overlay' }
} as const satisfies ThemeRoleMap
