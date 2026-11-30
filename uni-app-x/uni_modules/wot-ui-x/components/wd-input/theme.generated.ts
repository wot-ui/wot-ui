// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const inputTheme = {
  'action-margin': { token: 'input-icon-margin', consumer: 'input.icon-gap', property: 'margin-left', selector: '.wd-input__action--margin' },
  bg: { token: 'input-bg', consumer: 'input.root', property: 'background-color', selector: '.wd-input--bg' },
  'count-color': { token: 'input-count-color', consumer: 'input.count', property: 'color', selector: '.wd-input__count--color' },
  'count-font-size': { token: 'input-count-font-size', consumer: 'input.count', property: 'font-size', selector: '.wd-input__count--font-size' },
  'count-line-height': {
    token: 'input-count-line-height',
    consumer: 'input.count',
    property: 'line-height',
    selector: '.wd-input__count--line-height'
  },
  'count-margin': { token: 'input-count-margin', consumer: 'input.count', property: 'margin-left', selector: '.wd-input__count--margin' },
  'icon-color': { token: 'input-icon-color', consumer: 'input.icon', property: 'color', selector: '.wd-input__icon--color' },
  'icon-font-size': { token: 'input-icon-font-size', consumer: 'input.icon', property: 'font-size', selector: '.wd-input__icon--font-size' },
  'inner-color': { token: 'input-inner-color', consumer: 'input.text', property: 'color', selector: '.wd-input__inner--normal' },
  'inner-disabled-color': { token: 'input-disabled-color', consumer: 'input.text', property: 'color', selector: '.wd-input__inner--disabled' },
  'inner-error-color': { token: 'input-error-color', consumer: 'input.text', property: 'color', selector: '.wd-input__inner--error' },
  'inner-font-size': { token: 'input-inner-font-size', consumer: 'input.text', property: 'font-size', selector: '.wd-input__inner--font-size' },
  'inner-height': { token: 'input-inner-height', consumer: 'input.text', property: 'height', selector: '.wd-input__inner--height' },
  'inner-placeholder-color': {
    token: 'input-inner-placeholder-color',
    consumer: 'input.placeholder',
    property: 'color',
    selector: '.wd-input__placeholder--normal'
  },
  padding: { token: 'input-padding', consumer: 'input.root', property: 'padding', selector: '.wd-input--padding' },
  'placeholder-disabled-color': {
    token: 'input-disabled-color',
    consumer: 'input.placeholder',
    property: 'color',
    selector: '.wd-input__placeholder--disabled'
  },
  'prefix-margin': { token: 'input-icon-margin', consumer: 'input.icon-gap', property: 'margin-right', selector: '.wd-input__prefix--margin' }
} as const satisfies ThemeRoleMap
