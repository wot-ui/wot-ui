// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tooltipTheme = {
  bg: { token: 'tooltip-bg', consumer: 'tooltip.container', property: 'background-color', selector: '.wd-tooltip__container--bg' },
  'box-shadow': { token: 'tooltip-box-shadow', consumer: 'tooltip.container', property: 'box-shadow', selector: '.wd-tooltip__container--shadow' },
  'close-icon-padding': {
    token: 'tooltip-close-icon-padding',
    consumer: 'tooltip.close-padding',
    property: 'padding',
    selector: '.wd-tooltip__close--padding'
  },
  color: { token: 'tooltip-color', consumer: 'tooltip.inner', property: 'color', selector: '.wd-tooltip__inner--text' },
  'font-size': { token: 'tooltip-font-size', consumer: 'tooltip.inner', property: 'font-size', selector: '.wd-tooltip__inner--text' },
  'line-height': { token: 'tooltip-line-height', consumer: 'tooltip.inner', property: 'line-height', selector: '.wd-tooltip__inner--text' },
  padding: { token: 'tooltip-padding', consumer: 'tooltip.inner', property: 'padding', selector: '.wd-tooltip__inner--padding' },
  radius: { token: 'tooltip-radius', consumer: 'tooltip.container', property: 'border-radius', selector: '.wd-tooltip__container--radius' }
} as const satisfies ThemeRoleMap
