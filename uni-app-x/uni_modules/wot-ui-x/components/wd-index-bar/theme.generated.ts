// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const indexBarTheme = decodeThemeRoles(
  'index-bar-',
  '.wd-index-bar--',
  ['index-bar.current', 'index-bar.current-text', 'index-bar.index', 'index-bar.index-text', 'index-bar.sidebar'],
  ['background-color', 'color', 'font-size', 'height', 'width', 'z-index', 'border-radius', 'font-weight', 'line-height', 'right'],
  {
    'current-bg': [0, 0, 'index-bar-current-index-bg', '.wd-index-bar__current-index'],
    'current-color': [0, 1, 'index-bar-current-index-color', '.wd-index-bar__current-index'],
    'current-font-size': [0, 2, 'index-bar-current-index-font-size', '.wd-index-bar__current-index'],
    'current-height': [0, 3, 'index-bar-current-index-size', '.wd-index-bar__current-index'],
    'current-text-color': [1, 1, 'index-bar-current-index-color', '.wd-index-bar__current-index-text'],
    'current-text-font-size': [1, 2, 'index-bar-current-index-font-size', '.wd-index-bar__current-index-text'],
    'current-width': [0, 4, 'index-bar-current-index-size', '.wd-index-bar__current-index'],
    'current-z-index': [0, 5, 'index-bar-current-index-z-index', '.wd-index-bar__current-index'],
    'index-height': [2, 3, '', '.wd-index-bar__index'],
    'index-radius': [2, 6, 'index-bar-index-border-radius', '.wd-index-bar__index'],
    'index-text-color': [3, 1, 'index-bar-index-color', '.wd-index-bar__index-text'],
    'index-text-font-size': [3, 2, 'index-bar-index-font-size', '.wd-index-bar__index-text'],
    'index-text-font-weight': [3, 7, 'index-bar-index-font-weight', '.wd-index-bar__index-text'],
    'index-text-line-height': [3, 8, 'index-bar-index-height', '.wd-index-bar__index-text'],
    'index-width': [2, 4, '', '.wd-index-bar__index'],
    'sidebar-right': [4, 9, '', '.wd-index-bar__sidebar']
  }
)
