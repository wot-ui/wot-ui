// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const tabsTheme = {
  'nav-bg': { token: 'tabs-nav-bg', consumer: 'tabs.root', property: 'background-color', selector: '.wd-tabs' },
  'nav-color': { token: 'tabs-nav-color', consumer: 'tabs.title', property: 'color', selector: '.wd-tabs__title--nav-color' },
  'nav-color-active': { token: 'tabs-nav-color-active', consumer: 'tabs.title', property: 'color', selector: '.wd-tabs__title--nav-color-active' },
  'nav-color-disabled': {
    token: 'tabs-nav-color-disabled',
    consumer: 'tabs.title',
    property: 'color',
    selector: '.wd-tabs__title--nav-color-disabled'
  },
  'nav-font-weight-active': {
    token: 'tabs-nav-font-weight-active',
    consumer: 'tabs.title',
    property: 'font-weight',
    selector: '.wd-tabs__title--nav-font-weight-active'
  },
  'nav-item-font-size': { token: 'tabs-nav-item-font-size', consumer: 'tabs.title', property: 'font-size', selector: '.wd-tabs__title' },
  'nav-item-line-height': { token: 'tabs-nav-item-line-height', consumer: 'tabs.title', property: 'line-height', selector: '.wd-tabs__title' },
  'nav-item-padding': { token: 'tabs-nav-item-padding', consumer: 'tabs.item', property: 'padding', selector: '.wd-tabs__nav-item' },
  'nav-line-bg': { token: 'tabs-nav-line-bg', consumer: 'tabs.line', property: 'background-color', selector: '.wd-tabs__line' },
  'nav-line-bottom': { token: 'tabs-nav-line-bottom', consumer: 'tabs.line', property: 'bottom', selector: '.wd-tabs__line--nav-line-bottom' },
  'nav-line-height': { token: 'tabs-nav-line-height', consumer: 'tabs.line', property: 'height', selector: '.wd-tabs__line--nav-line-height' },
  'nav-line-width': { token: 'tabs-nav-line-width', consumer: 'tabs.line', property: 'width', selector: '.wd-tabs__line--nav-line-width' }
} as const satisfies ThemeRoleMap
