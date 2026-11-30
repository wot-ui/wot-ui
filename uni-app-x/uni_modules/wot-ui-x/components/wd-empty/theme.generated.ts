// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const emptyTheme = {
  'icon-color': { token: 'empty-icon-color', consumer: 'empty.icon', property: 'color', selector: '.wd-empty__icon-probe' },
  'icon-font-size': { token: 'empty-icon-size', consumer: 'empty.icon', property: 'font-size', selector: '.wd-empty__icon-size-probe' },
  'padding-bottom': { token: 'empty-padding-bottom', consumer: 'empty.root', property: 'padding-bottom', selector: '.wd-empty' },
  'text-color': { token: 'empty-text-color', consumer: 'empty.text', property: 'color', selector: '.wd-empty__text-content' },
  'text-font-size': { token: 'empty-text-font-size', consumer: 'empty.text', property: 'font-size', selector: '.wd-empty__text-content' },
  'text-font-weight': { token: 'empty-text-font-weight', consumer: 'empty.text', property: 'font-weight', selector: '.wd-empty__text-content' },
  'text-line-height': { token: 'empty-text-line-height', consumer: 'empty.text', property: 'line-height', selector: '.wd-empty__text-content' },
  'text-margin-top': { token: 'empty-text-margin-top', consumer: 'empty.text', property: 'margin-top', selector: '.wd-empty__text' }
} as const satisfies ThemeRoleMap
