// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const tooltipTheme = decodeThemeRoles(
  'tooltip-',
  '.wd-tooltip--',
  ['tooltip.container', 'tooltip.close-padding', 'tooltip.inner'],
  ['background-color', 'box-shadow', 'padding', 'color', 'font-size', 'line-height', 'border-radius'],
  {
    bg: [0, 0, '', '.wd-tooltip__container--bg'],
    'box-shadow': [0, 1, '', '.wd-tooltip__container--shadow'],
    'close-icon-padding': [1, 2, '', '.wd-tooltip__close--padding'],
    color: [2, 3, '', '.wd-tooltip__inner--text'],
    'font-size': [2, 4, '', '.wd-tooltip__inner--text'],
    'line-height': [2, 5, '', '.wd-tooltip__inner--text'],
    padding: [2, 2, '', '.wd-tooltip__inner--padding'],
    radius: [0, 6, '', '.wd-tooltip__container--radius']
  }
)
