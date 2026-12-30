// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const collapseTheme = decodeThemeRoles(
  'collapse-',
  '.wd-collapse--',
  ['collapse.icon', 'collapse.root', 'collapse.content', 'collapse.more-text', 'collapse.more'],
  ['font-size', 'background-color', 'color', 'margin-top', 'margin-right', 'padding'],
  {
    'arrow-font-size': [0, 0, 'collapse-arrow-size', '.wd-collapse__icon-size-probe'],
    bg: [1, 1, '', '.wd-collapse'],
    'body-color': [2, 2, '', '.wd-collapse__content'],
    'body-font-size': [2, 0, '', '.wd-collapse__content'],
    'more-color': [3, 2, '', '.wd-collapse__more-text'],
    'more-font-size': [3, 0, '', '.wd-collapse__more-text'],
    'more-margin-top': [4, 3, '', '.wd-collapse__more'],
    'more-text-margin-right': [3, 4, '', '.wd-collapse__more-text'],
    padding: [1, 5, '', '.wd-collapse--viewmore']
  }
)
