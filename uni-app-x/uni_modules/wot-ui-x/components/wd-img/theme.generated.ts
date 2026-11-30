// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const imgTheme = {
  'error-color': { token: 'img-error-color', consumer: 'img.placeholder', property: 'color', selector: '.wd-img__error' },
  'error-font-size': { token: 'img-error-font-size', consumer: 'img.placeholder', property: 'font-size', selector: '.wd-img__error' },
  'loading-bg': { token: 'img-loading-bg', consumer: 'img.placeholder', property: 'background-color', selector: '.wd-img__loading' },
  'loading-color': { token: 'img-loading-color', consumer: 'img.placeholder', property: 'color', selector: '.wd-img__loading' },
  'loading-font-size': { token: 'img-loading-font-size', consumer: 'img.placeholder', property: 'font-size', selector: '.wd-img__loading' }
} as const satisfies ThemeRoleMap
