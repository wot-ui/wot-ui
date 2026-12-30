// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const imgTheme = decodeThemeRoles('img-', '.wd-img--', ['img.placeholder'], ['color', 'font-size', 'background-color'], {
  'error-color': [0, 0, '', '.wd-img__error'],
  'error-font-size': [0, 1, '', '.wd-img__error'],
  'loading-bg': [0, 2, '', '.wd-img__loading'],
  'loading-color': [0, 0, '', '.wd-img__loading'],
  'loading-font-size': [0, 1, '', '.wd-img__loading']
})
