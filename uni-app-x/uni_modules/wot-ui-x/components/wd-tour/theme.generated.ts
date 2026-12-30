// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const tourTheme = decodeThemeRoles(
  'tour-',
  '.wd-tour--',
  ['tour.buttons', 'tour.info', 'tour.popover', 'tour.popover-wrapper', 'tour.root'],
  ['margin-top', 'color', 'font-size', 'line-height', 'background-color', 'max-width', 'min-width', 'padding', 'border-radius', 'z-index'],
  {
    'buttons-margin-top': [0, 0, '', '.wd-tour__buttons'],
    'info-color': [1, 1, '', '.wd-tour__info'],
    'info-font-size': [1, 2, '', '.wd-tour__info'],
    'info-line-height': [1, 3, '', '.wd-tour__info'],
    'popover-bg': [2, 4, '', '.wd-tour__popover'],
    'popover-max-width': [2, 5, '', '.wd-tour__popover'],
    'popover-min-width': [2, 6, '', '.wd-tour__popover'],
    'popover-padding': [2, 7, '', '.wd-tour__popover'],
    'popover-radius': [2, 8, '', '.wd-tour__popover'],
    'popover-z-index': [3, 9, '', '.wd-tour__popover-wrapper'],
    'z-index': [4, 9, '', '.wd-tour']
  }
)
