// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tourTheme = {
  'buttons-margin-top': { token: 'tour-buttons-margin-top', consumer: 'tour.buttons', property: 'margin-top', selector: '.wd-tour__buttons' },
  'info-color': { token: 'tour-info-color', consumer: 'tour.info', property: 'color', selector: '.wd-tour__info' },
  'info-font-size': { token: 'tour-info-font-size', consumer: 'tour.info', property: 'font-size', selector: '.wd-tour__info' },
  'info-line-height': { token: 'tour-info-line-height', consumer: 'tour.info', property: 'line-height', selector: '.wd-tour__info' },
  'popover-bg': { token: 'tour-popover-bg', consumer: 'tour.popover', property: 'background-color', selector: '.wd-tour__popover' },
  'popover-max-width': { token: 'tour-popover-max-width', consumer: 'tour.popover', property: 'max-width', selector: '.wd-tour__popover' },
  'popover-min-width': { token: 'tour-popover-min-width', consumer: 'tour.popover', property: 'min-width', selector: '.wd-tour__popover' },
  'popover-padding': { token: 'tour-popover-padding', consumer: 'tour.popover', property: 'padding', selector: '.wd-tour__popover' },
  'popover-radius': { token: 'tour-popover-radius', consumer: 'tour.popover', property: 'border-radius', selector: '.wd-tour__popover' },
  'popover-z-index': { token: 'tour-popover-z-index', consumer: 'tour.popover-wrapper', property: 'z-index', selector: '.wd-tour__popover-wrapper' },
  'z-index': { token: 'tour-z-index', consumer: 'tour.root', property: 'z-index', selector: '.wd-tour' }
} as const satisfies ThemeRoleMap
