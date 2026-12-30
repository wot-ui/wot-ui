// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const loadmoreTheme = decodeThemeRoles(
  'loadmore-',
  '.wd-loadmore--',
  ['loadmore.root', 'loadmore.loading', 'loadmore.refresh'],
  ['color', 'font-size', 'min-height', 'line-height', 'height', 'width', 'margin-right', 'padding', 'margin'],
  {
    'color-root': [0, 0, 'loadmore-color', '.wd-loadmore'],
    'color-text': [0, 0, 'loadmore-color', '.wd-loadmore__text'],
    'font-size-refresh': [0, 1, 'loadmore-font-size', '.wd-loadmore__refresh-text'],
    'font-size-text': [0, 1, 'loadmore-font-size', '.wd-loadmore__text'],
    height: [0, 2, '', '.wd-loadmore'],
    'line-height-refresh': [0, 3, 'loadmore-line-height', '.wd-loadmore__refresh-text'],
    'line-height-text': [0, 3, 'loadmore-line-height', '.wd-loadmore__text'],
    'loading-size-height': [1, 4, 'loadmore-loading-size', '.wd-loadmore__loading-size-probe'],
    'loading-size-width': [1, 5, 'loadmore-loading-size', '.wd-loadmore__loading-size-probe'],
    'loading-spacing': [0, 6, '', '.wd-loadmore__loading-wrap'],
    padding: [0, 7, '', '.wd-loadmore'],
    'refresh-color': [2, 0, '', '.wd-loadmore__refresh-text'],
    'refresh-font-size': [2, 1, '', '.wd-loadmore__refresh-size-probe'],
    'retry-spacing': [0, 8, '', '.wd-loadmore__refresh-text']
  }
)
