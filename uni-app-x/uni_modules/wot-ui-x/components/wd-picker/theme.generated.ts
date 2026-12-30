// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const pickerTheme = decodeThemeRoles(
  'picker-',
  '.wd-picker--',
  [
    'picker.action',
    'picker.wraper',
    'picker.action-cancel-text',
    'picker.action-confirm-text',
    'picker.title-text',
    'picker.title-text-font-size',
    'picker.title-text-font-weight',
    'picker.title-text-line-height',
    'picker.toolbar'
  ],
  ['height', 'background-color', 'color', 'font-size', 'line-height', 'font-weight'],
  {
    'action-height': [0, 0, 'picker-toolbar-height', '.wd-picker__action--height'],
    bg: [1, 1, '', '.wd-picker__wraper--bg'],
    'cancel-color': [2, 2, 'picker-action-color-cancel', '.wd-picker__action-text--cancel-color'],
    'cancel-font-size': [2, 3, 'picker-action-font-size', '.wd-picker__action-text--cancel-font-size'],
    'cancel-line-height': [2, 4, 'picker-toolbar-height', '.wd-picker__action-text--cancel-line-height'],
    'confirm-color': [3, 2, 'picker-action-color-confirm', '.wd-picker__action-text--confirm-color'],
    'confirm-font-size': [3, 3, 'picker-action-font-size', '.wd-picker__action-text--confirm-font-size'],
    'confirm-line-height': [3, 4, 'picker-toolbar-height', '.wd-picker__action-text--confirm-line-height'],
    'title-color': [4, 2, '', '.wd-picker__title-text--color'],
    'title-font-size': [5, 3, '', '.wd-picker__title-text--font-size'],
    'title-font-weight': [6, 5, '', '.wd-picker__title-text--font-weight'],
    'title-line-height': [7, 4, '', '.wd-picker__title-text--line-height'],
    'toolbar-height': [8, 0, '', '.wd-picker__toolbar--height']
  }
)
