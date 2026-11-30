// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const cardTheme = {
  bg: { token: 'card-bg', consumer: 'card.root', property: 'background-color', selector: '.wd-card' },
  'content-border-color': {
    token: 'card-content-border-color',
    consumer: 'card.border',
    property: 'background-color',
    selector: '.wd-card__content-border'
  },
  'content-color': { token: 'card-content-color', consumer: 'card.content', property: 'color', selector: '.wd-card__content' },
  'content-font-size': { token: 'card-content-font-size', consumer: 'card.content', property: 'font-size', selector: '.wd-card__content' },
  'content-line-height': { token: 'card-content-line-height', consumer: 'card.content', property: 'line-height', selector: '.wd-card__content' },
  'content-padding': { token: 'card-content-padding', consumer: 'card.content', property: 'padding', selector: '.wd-card__content' },
  'footer-border-color': {
    token: 'card-footer-border-color',
    consumer: 'card.border',
    property: 'background-color',
    selector: '.wd-card__footer-border'
  },
  'footer-padding': { token: 'card-footer-padding', consumer: 'card.footer', property: 'padding', selector: '.wd-card__footer' },
  'margin-bottom': { token: 'card-margin-bottom', consumer: 'card.root', property: 'margin-bottom', selector: '.wd-card' },
  'margin-horizontal-left': { token: 'card-margin-horizontal', consumer: 'card.root', property: 'margin-left', selector: '.wd-card' },
  'margin-horizontal-right': { token: 'card-margin-horizontal', consumer: 'card.root', property: 'margin-right', selector: '.wd-card' },
  radius: { token: 'card-radius', consumer: 'card.root', property: 'border-radius', selector: '.wd-card' },
  shadow: { token: 'card-shadow', consumer: 'card.root', property: 'box-shadow', selector: '.wd-card' },
  'title-color': { token: 'card-title-color', consumer: 'card.title', property: 'color', selector: '.wd-card__title-text' },
  'title-font-size': { token: 'card-title-font-size', consumer: 'card.title', property: 'font-size', selector: '.wd-card__title-text' },
  'title-font-weight': { token: 'card-title-font-weight', consumer: 'card.title', property: 'font-weight', selector: '.wd-card__title-text' },
  'title-line-height': { token: 'card-title-line-height', consumer: 'card.title', property: 'line-height', selector: '.wd-card__title-text' },
  'title-padding': { token: 'card-title-padding', consumer: 'card.title', property: 'padding', selector: '.wd-card__title' },
  transition: { token: 'card-transition', consumer: 'card.root', property: 'transition', selector: '.wd-card' }
} as const satisfies ThemeRoleMap
