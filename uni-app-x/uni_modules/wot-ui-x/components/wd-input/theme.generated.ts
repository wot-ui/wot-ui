// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const inputTheme = decodeThemeRoles(
  'input-',
  '.wd-input--',
  ['input.icon-gap', 'input.root', 'input.count', 'input.icon', 'input.text', 'input.placeholder'],
  ['margin-left', 'background-color', 'color', 'font-size', 'line-height', 'height', 'padding', 'margin-right'],
  {
    'action-margin': [0, 0, 'input-icon-margin', '.wd-input__action--margin'],
    bg: [1, 1],
    'count-color': [2, 2, '', '.wd-input__count--color'],
    'count-font-size': [2, 3, '', '.wd-input__count--font-size'],
    'count-line-height': [2, 4, '', '.wd-input__count--line-height'],
    'count-margin': [2, 0, '', '.wd-input__count--margin'],
    'icon-color': [3, 2, '', '.wd-input__icon--color'],
    'icon-font-size': [3, 3, '', '.wd-input__icon--font-size'],
    'inner-color': [4, 2, '', '.wd-input__inner--normal'],
    'inner-disabled-color': [4, 2, 'input-disabled-color', '.wd-input__inner--disabled'],
    'inner-error-color': [4, 2, 'input-error-color', '.wd-input__inner--error'],
    'inner-font-size': [4, 3, '', '.wd-input__inner--font-size'],
    'inner-height': [4, 5, '', '.wd-input__inner--height'],
    'inner-placeholder-color': [5, 2, '', '.wd-input__placeholder--normal'],
    padding: [1, 6],
    'placeholder-disabled-color': [5, 2, 'input-disabled-color', '.wd-input__placeholder--disabled'],
    'prefix-margin': [0, 7, 'input-icon-margin', '.wd-input__prefix--margin']
  }
)
