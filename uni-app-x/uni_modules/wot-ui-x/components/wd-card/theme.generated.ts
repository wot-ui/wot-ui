// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const cardTheme = decodeThemeRoles(
  'card-',
  '.wd-card--',
  ['card.root', 'card.border', 'card.content', 'card.footer', 'card.title'],
  [
    'background-color',
    'color',
    'font-size',
    'line-height',
    'padding',
    'margin-bottom',
    'margin-left',
    'margin-right',
    'border-radius',
    'box-shadow',
    'font-weight',
    'transition'
  ],
  {
    bg: [0, 0, '', '.wd-card'],
    'content-border-color': [1, 0, '', '.wd-card__content-border'],
    'content-color': [2, 1, '', '.wd-card__content'],
    'content-font-size': [2, 2, '', '.wd-card__content'],
    'content-line-height': [2, 3, '', '.wd-card__content'],
    'content-padding': [2, 4, '', '.wd-card__content'],
    'footer-border-color': [1, 0, '', '.wd-card__footer-border'],
    'footer-padding': [3, 4, '', '.wd-card__footer'],
    'margin-bottom': [0, 5, '', '.wd-card'],
    'margin-horizontal-left': [0, 6, 'card-margin-horizontal', '.wd-card'],
    'margin-horizontal-right': [0, 7, 'card-margin-horizontal', '.wd-card'],
    radius: [0, 8, '', '.wd-card'],
    shadow: [0, 9, '', '.wd-card'],
    'title-color': [4, 1, '', '.wd-card__title-text'],
    'title-font-size': [4, 2, '', '.wd-card__title-text'],
    'title-font-weight': [4, 10, '', '.wd-card__title-text'],
    'title-line-height': [4, 3, '', '.wd-card__title-text'],
    'title-padding': [4, 4, '', '.wd-card__title'],
    transition: [0, 11, '', '.wd-card']
  }
)
