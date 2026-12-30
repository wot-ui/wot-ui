// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const switchTheme = decodeThemeRoles(
  'switch-',
  '.wd-switch--',
  ['switch.action', 'switch.action-icon', 'switch.inner', 'switch.content-icon', 'switch.text', 'switch.root'],
  ['background-color', 'color', 'opacity', 'font-size', 'border-radius', 'margin-left', 'margin-right', 'transition-duration', 'transition'],
  {
    'color-action-bg': [0, 0, '', '.wd-switch__action--bg'],
    'color-action-icon': [1, 1, '', '.wd-switch__action-icon--color'],
    'color-active-bg': [2, 0, '', '.wd-switch__inner--active-bg'],
    'color-active-icon': [3, 1, '', '.wd-switch__inner-icon--active'],
    'color-inactive-bg': [2, 0, '', '.wd-switch__inner--inactive-bg'],
    'color-inactive-icon': [3, 1, '', '.wd-switch__inner-icon--inactive'],
    'color-inner-active-text': [4, 1, '', '.wd-switch__inner-text--active'],
    'color-inner-inactive-text': [4, 1, '', '.wd-switch__inner-text--inactive'],
    disabled: [5, 2],
    'inner-font-size': [4, 3, '', '.wd-switch__inner-text--font-size'],
    radius: [2, 4, '', '.wd-switch__inner--square'],
    'radius-action': [0, 4, '', '.wd-switch__action--square'],
    'radius-action-full': [0, 4, '', '.wd-switch__action'],
    'radius-full': [2, 4, '', '.wd-switch__inner'],
    'spacing-content-icon-left': [3, 5, 'switch-spacing', '.wd-switch__inner-icon--margin-left'],
    'spacing-content-icon-right': [3, 6, 'switch-spacing', '.wd-switch__inner-icon--margin-right'],
    'spacing-text-left': [4, 5, 'switch-spacing', '.wd-switch__inner-text--margin-left'],
    'spacing-text-right': [4, 6, 'switch-spacing', '.wd-switch__inner-text--margin-right'],
    'transition-duration-action': [0, 7, 'switch-transition-duration', '.wd-switch__action-duration-probe'],
    'transition-duration-inner': [2, 8, 'switch-transition-duration', '.wd-switch__inner-duration-probe']
  }
)
