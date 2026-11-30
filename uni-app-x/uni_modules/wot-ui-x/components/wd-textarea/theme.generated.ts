// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const textareaTheme = {
  bg: { token: 'textarea-bg', consumer: 'textarea.root', property: 'background-color', selector: '.wd-textarea--bg' },
  'clear-margin': { token: 'textarea-icon-margin', consumer: 'textarea.icon-gap', property: 'margin-left', selector: '.wd-textarea__clear--margin' },
  'count-color': { token: 'textarea-count-color', consumer: 'textarea.count', property: 'color', selector: '.wd-textarea__count-text--color' },
  'count-font-size': {
    token: 'textarea-count-font-size',
    consumer: 'textarea.count',
    property: 'font-size',
    selector: '.wd-textarea__count-text--font-size'
  },
  'count-line-height': {
    token: 'textarea-count-line-height',
    consumer: 'textarea.count',
    property: 'line-height',
    selector: '.wd-textarea__count-text--line-height'
  },
  'icon-color': { token: 'textarea-icon-color', consumer: 'textarea.icon', property: 'color', selector: '.wd-textarea__icon--color' },
  'icon-font-size': { token: 'textarea-icon-font-size', consumer: 'textarea.icon', property: 'font-size', selector: '.wd-textarea__icon--font-size' },
  'inner-color': { token: 'textarea-inner-color', consumer: 'textarea.text', property: 'color', selector: '.wd-textarea__inner--normal' },
  'inner-disabled-color': {
    token: 'textarea-disabled-color',
    consumer: 'textarea.text',
    property: 'color',
    selector: '.wd-textarea__inner--disabled'
  },
  'inner-error-color': { token: 'textarea-error-color', consumer: 'textarea.text', property: 'color', selector: '.wd-textarea__inner--error' },
  'inner-font-size': {
    token: 'textarea-inner-font-size',
    consumer: 'textarea.text',
    property: 'font-size',
    selector: '.wd-textarea__inner--font-size'
  },
  'inner-line-height': {
    token: 'textarea-inner-line-height',
    consumer: 'textarea.text',
    property: 'line-height',
    selector: '.wd-textarea__inner--line-height'
  },
  'inner-min-height': {
    token: 'textarea-inner-min-height',
    consumer: 'textarea.text',
    property: 'min-height',
    selector: '.wd-textarea__inner--min-height'
  },
  'inner-placeholder-color': {
    token: 'textarea-inner-placeholder-color',
    consumer: 'textarea.placeholder',
    property: 'color',
    selector: '.wd-textarea__placeholder--normal'
  },
  padding: { token: 'textarea-padding', consumer: 'textarea.root', property: 'padding', selector: '.wd-textarea--padding' },
  'placeholder-disabled-color': {
    token: 'textarea-disabled-color',
    consumer: 'textarea.placeholder',
    property: 'color',
    selector: '.wd-textarea__placeholder--disabled'
  },
  'prefix-margin': {
    token: 'textarea-icon-margin',
    consumer: 'textarea.icon-gap',
    property: 'margin-right',
    selector: '.wd-textarea__prefix--margin'
  }
} as const satisfies ThemeRoleMap
