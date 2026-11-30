// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const gridItemTheme = {
  bg: { token: 'grid-item-bg', consumer: 'grid-item.content', property: 'background-color', selector: '.wd-grid-item__content' },
  'border-bg': { token: 'grid-item-border-color', consumer: 'grid-item.border', property: 'background-color', selector: '.wd-grid-item__border' },
  'border-color': {
    token: 'grid-item-border-color',
    consumer: 'grid-item.border',
    property: 'border-color',
    selector: '.wd-grid-item__content--around'
  },
  'border-height': { token: 'grid-item-border-width', consumer: 'grid-item.border', property: 'height', selector: '.wd-grid-item__border--top' },
  'border-thickness': { token: 'grid-item-border-width', consumer: 'grid-item.border', property: 'width', selector: '.wd-grid-item__border--right' },
  'border-width': {
    token: 'grid-item-border-width',
    consumer: 'grid-item.border',
    property: 'border-width',
    selector: '.wd-grid-item__content--around'
  },
  'font-size': { token: 'grid-item-font-size', consumer: 'grid-item.text', property: 'font-size', selector: '.wd-grid-item__text' },
  'hover-bg': { token: 'grid-item-hover-bg', consumer: 'grid-item.hover', property: 'background-color', selector: '.wd-grid-item__content--hover' },
  'line-height': { token: 'grid-item-line-height', consumer: 'grid-item.text', property: 'line-height', selector: '.wd-grid-item__text' },
  padding: { token: 'grid-item-padding', consumer: 'grid-item.content', property: 'padding', selector: '.wd-grid-item__content' },
  'spacing-bottom': {
    token: 'grid-item-text-spacing',
    consumer: 'grid-item.spacing',
    property: 'margin-bottom',
    selector: '.wd-grid-item__text--spacing-bottom'
  },
  'spacing-left': {
    token: 'grid-item-text-spacing',
    consumer: 'grid-item.spacing',
    property: 'margin-left',
    selector: '.wd-grid-item__text--spacing-left'
  },
  'spacing-right': {
    token: 'grid-item-text-spacing',
    consumer: 'grid-item.spacing',
    property: 'margin-right',
    selector: '.wd-grid-item__text--spacing-right'
  },
  'spacing-top': {
    token: 'grid-item-text-spacing',
    consumer: 'grid-item.spacing',
    property: 'margin-top',
    selector: '.wd-grid-item__text--spacing-top'
  },
  'text-color': { token: 'grid-item-text-color', consumer: 'grid-item.text', property: 'color', selector: '.wd-grid-item__text' }
} as const satisfies ThemeRoleMap
