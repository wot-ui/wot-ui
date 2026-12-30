// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const collapseItemTheme = decodeThemeRoles(
  'collapse-item-',
  '.wd-collapse-item--',
  ['collapse-item.icon', 'collapse-item.body', 'collapse-item.header', 'collapse-item.title'],
  ['color', 'font-size', 'line-height', 'padding'],
  {
    'arrow-color': [0, 0, '', '.wd-collapse-item__icon-probe'],
    'arrow-font-size': [0, 1, 'collapse-item-arrow-size', '.wd-collapse-item__icon-size-probe'],
    'body-color': [1, 0, '', '.wd-collapse-item__body'],
    'body-font-size': [1, 1, '', '.wd-collapse-item__body'],
    'body-line-height': [1, 2, '', '.wd-collapse-item__body'],
    'body-padding': [1, 3, '', '.wd-collapse-item__body'],
    'header-padding': [2, 3, '', '.wd-collapse-item__header'],
    'title-color': [3, 0, '', '.wd-collapse-item__title'],
    'title-font-size': [3, 1, '', '.wd-collapse-item__title'],
    'title-line-height': [3, 2, '', '.wd-collapse-item__title']
  }
)
