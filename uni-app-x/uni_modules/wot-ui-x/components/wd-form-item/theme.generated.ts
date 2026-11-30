// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const formItemTheme = {
  'disabled-label': { token: 'form-item-disabled-color', consumer: 'form-item.label', property: 'color', selector: '.wd-form-item__title--disabled' },
  'disabled-placeholder': {
    token: 'form-item-disabled-color',
    consumer: 'form-item.placeholder',
    property: 'color',
    selector: '.wd-form-item__placeholder--disabled'
  },
  'disabled-value': { token: 'form-item-disabled-color', consumer: 'form-item.value', property: 'color', selector: '.wd-form-item__value--disabled' },
  'error-message-color': {
    token: 'form-item-error-message-color',
    consumer: 'form-item.error',
    property: 'color',
    selector: '.wd-form-item__error-text--color'
  },
  'error-message-font-size': {
    token: 'form-item-error-message-font-size',
    consumer: 'form-item.error',
    property: 'font-size',
    selector: '.wd-form-item__error-text--font-size'
  },
  'error-message-line-height': {
    token: 'form-item-error-message-line-height',
    consumer: 'form-item.error',
    property: 'line-height',
    selector: '.wd-form-item__error-text--line-height'
  },
  'error-message-margin-top': {
    token: 'form-item-error-message-margin-top',
    consumer: 'form-item.error',
    property: 'margin-top',
    selector: '.wd-form-item__error-message--margin-top'
  },
  'placeholder-color': {
    token: 'form-item-placeholder-color',
    consumer: 'form-item.placeholder',
    property: 'color',
    selector: '.wd-form-item__placeholder--normal'
  }
} as const satisfies ThemeRoleMap
