// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const loadmoreTheme = {
  'color-root': { token: 'loadmore-color', consumer: 'loadmore.root', property: 'color', selector: '.wd-loadmore' },
  'color-text': { token: 'loadmore-color', consumer: 'loadmore.root', property: 'color', selector: '.wd-loadmore__text' },
  'font-size-refresh': { token: 'loadmore-font-size', consumer: 'loadmore.root', property: 'font-size', selector: '.wd-loadmore__refresh-text' },
  'font-size-text': { token: 'loadmore-font-size', consumer: 'loadmore.root', property: 'font-size', selector: '.wd-loadmore__text' },
  height: { token: 'loadmore-height', consumer: 'loadmore.root', property: 'min-height', selector: '.wd-loadmore' },
  'line-height-refresh': {
    token: 'loadmore-line-height',
    consumer: 'loadmore.root',
    property: 'line-height',
    selector: '.wd-loadmore__refresh-text'
  },
  'line-height-text': { token: 'loadmore-line-height', consumer: 'loadmore.root', property: 'line-height', selector: '.wd-loadmore__text' },
  'loading-size-height': {
    token: 'loadmore-loading-size',
    consumer: 'loadmore.loading',
    property: 'height',
    selector: '.wd-loadmore__loading-size-probe'
  },
  'loading-size-width': {
    token: 'loadmore-loading-size',
    consumer: 'loadmore.loading',
    property: 'width',
    selector: '.wd-loadmore__loading-size-probe'
  },
  'loading-spacing': {
    token: 'loadmore-loading-spacing',
    consumer: 'loadmore.root',
    property: 'margin-right',
    selector: '.wd-loadmore__loading-wrap'
  },
  'more-action-color': {
    token: 'loadmore-refresh-color',
    consumer: 'loadmore.more-action',
    property: 'color',
    selector: '.wd-loadmore__text--action'
  },
  padding: { token: 'loadmore-padding', consumer: 'loadmore.root', property: 'padding', selector: '.wd-loadmore' },
  'refresh-color': { token: 'loadmore-refresh-color', consumer: 'loadmore.refresh', property: 'color', selector: '.wd-loadmore__refresh-text' },
  'refresh-font-size': {
    token: 'loadmore-refresh-font-size',
    consumer: 'loadmore.refresh',
    property: 'font-size',
    selector: '.wd-loadmore__refresh-size-probe'
  },
  'retry-spacing': { token: 'loadmore-retry-spacing', consumer: 'loadmore.root', property: 'margin', selector: '.wd-loadmore__refresh-text' }
} as const satisfies ThemeRoleMap
