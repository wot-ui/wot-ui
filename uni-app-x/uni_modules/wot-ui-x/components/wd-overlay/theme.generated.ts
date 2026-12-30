// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const overlayTheme = decodeThemeRoles('overlay-', '.wd-overlay--', ['overlay.root'], ['background-color'], {
  bg: [0, 0, '', '.wd-overlay']
})
