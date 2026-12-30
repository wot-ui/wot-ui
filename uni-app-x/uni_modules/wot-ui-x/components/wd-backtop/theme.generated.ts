// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const backtopTheme = decodeThemeRoles(
  'backtop-',
  '.wd-backtop--',
  ['backtop.root', 'backtop.icon', 'backtop.text'],
  ['background-color', 'border-color', 'color', 'height', 'font-size', 'border-radius', 'line-height', 'width'],
  {
    bg: [0, 0],
    'border-color': [0, 1, '', '.wd-backtop'],
    color: [0, 2, '', '.wd-backtop'],
    height: [0, 3, '', '.wd-backtop'],
    'icon-size': [1, 4, '', '.wd-backtop__icon-size-probe'],
    radius: [0, 5, '', '.wd-backtop--square'],
    'radius-circle': [0, 5, '', '.wd-backtop--circle'],
    'text-color': [2, 2, '', '.wd-backtop__text'],
    'text-font-size': [2, 4, '', '.wd-backtop__text'],
    'text-line-height': [2, 6, '', '.wd-backtop__text'],
    width: [0, 7, '', '.wd-backtop']
  }
)
