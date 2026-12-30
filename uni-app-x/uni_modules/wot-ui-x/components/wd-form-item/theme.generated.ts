// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const formItemTheme = decodeThemeRoles(
  'form-item-',
  '.wd-form-item--',
  ['form-item.label', 'form-item.placeholder', 'form-item.value', 'form-item.error'],
  ['color', 'font-size', 'line-height', 'margin-top'],
  {
    'disabled-label': [0, 0, 'form-item-disabled-color', '.wd-form-item__title--disabled'],
    'disabled-placeholder': [1, 0, 'form-item-disabled-color', '.wd-form-item__placeholder--disabled'],
    'disabled-value': [2, 0, 'form-item-disabled-color', '.wd-form-item__value--disabled'],
    'error-message-color': [3, 0, '', '.wd-form-item__error-text--color'],
    'error-message-font-size': [3, 1, '', '.wd-form-item__error-text--font-size'],
    'error-message-line-height': [3, 2, '', '.wd-form-item__error-text--line-height'],
    'error-message-margin-top': [3, 3, '', '.wd-form-item__error-message--margin-top'],
    'placeholder-color': [1, 0, '', '.wd-form-item__placeholder--normal']
  }
)
