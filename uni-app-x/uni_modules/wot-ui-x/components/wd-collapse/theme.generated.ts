// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const collapseTheme = {
  'arrow-font-size': { token: 'collapse-arrow-size', consumer: 'collapse.icon', property: 'font-size', selector: '.wd-collapse__icon-size-probe' },
  bg: { token: 'collapse-bg', consumer: 'collapse.root', property: 'background-color', selector: '.wd-collapse' },
  'body-color': { token: 'collapse-body-color', consumer: 'collapse.content', property: 'color', selector: '.wd-collapse__content' },
  'body-font-size': { token: 'collapse-body-font-size', consumer: 'collapse.content', property: 'font-size', selector: '.wd-collapse__content' },
  'more-color': { token: 'collapse-more-color', consumer: 'collapse.more-text', property: 'color', selector: '.wd-collapse__more-text' },
  'more-font-size': { token: 'collapse-more-font-size', consumer: 'collapse.more-text', property: 'font-size', selector: '.wd-collapse__more-text' },
  'more-margin-top': { token: 'collapse-more-margin-top', consumer: 'collapse.more', property: 'margin-top', selector: '.wd-collapse__more' },
  'more-text-margin-right': {
    token: 'collapse-more-text-margin-right',
    consumer: 'collapse.more-text',
    property: 'margin-right',
    selector: '.wd-collapse__more-text'
  },
  padding: { token: 'collapse-padding', consumer: 'collapse.root', property: 'padding', selector: '.wd-collapse--viewmore' }
} as const satisfies ThemeRoleMap
