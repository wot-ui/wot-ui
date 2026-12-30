// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const textareaTheme = decodeThemeRoles(
  'textarea-',
  '.wd-textarea--',
  ['textarea.root', 'textarea.icon-gap', 'textarea.count', 'textarea.icon', 'textarea.text', 'textarea.placeholder'],
  ['background-color', 'margin-left', 'color', 'font-size', 'line-height', 'min-height', 'padding', 'margin-right'],
  {
    bg: [0, 0],
    'clear-margin': [1, 1, 'textarea-icon-margin', '.wd-textarea__clear--margin'],
    'count-color': [2, 2, '', '.wd-textarea__count-text--color'],
    'count-font-size': [2, 3, '', '.wd-textarea__count-text--font-size'],
    'count-line-height': [2, 4, '', '.wd-textarea__count-text--line-height'],
    'icon-color': [3, 2, '', '.wd-textarea__icon--color'],
    'icon-font-size': [3, 3, '', '.wd-textarea__icon--font-size'],
    'inner-color': [4, 2, '', '.wd-textarea__inner--normal'],
    'inner-disabled-color': [4, 2, 'textarea-disabled-color', '.wd-textarea__inner--disabled'],
    'inner-error-color': [4, 2, 'textarea-error-color', '.wd-textarea__inner--error'],
    'inner-font-size': [4, 3, '', '.wd-textarea__inner--font-size'],
    'inner-line-height': [4, 4, '', '.wd-textarea__inner--line-height'],
    'inner-min-height': [4, 5, '', '.wd-textarea__inner--min-height'],
    'inner-placeholder-color': [5, 2, '', '.wd-textarea__placeholder--normal'],
    padding: [0, 6],
    'placeholder-disabled-color': [5, 2, 'textarea-disabled-color', '.wd-textarea__placeholder--disabled'],
    'prefix-margin': [1, 7, 'textarea-icon-margin', '.wd-textarea__prefix--margin']
  }
)
