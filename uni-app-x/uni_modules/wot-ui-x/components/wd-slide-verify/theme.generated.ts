// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const slideVerifyTheme = decodeThemeRoles(
  'slide-verify-',
  '.wd-slide-verify--',
  ['slide-verify.button', 'slide-verify.button-icon', 'slide-verify.root', 'slide-verify.success-text', 'slide-verify.text', 'slide-verify.track'],
  ['background', 'border-color', 'color', 'height', 'border-radius', 'box-shadow', 'width', 'opacity', 'font-size', 'line-height'],
  {
    'button-bg': [0, 0, '', '.wd-slide-verify__button--bg'],
    'button-border-color': [0, 1, '', '.wd-slide-verify__button--border-color'],
    'button-color': [1, 2, '', '.wd-slide-verify__button-icon--color'],
    'button-height': [0, 3, 'slide-verify-button-size', '.wd-slide-verify__button--size'],
    'button-radius': [0, 4, 'slide-verify-radius', '.wd-slide-verify__button--radius'],
    'button-shadow': [0, 5, '', '.wd-slide-verify__button--shadow'],
    'button-success-color': [1, 2, '', '.wd-slide-verify__button-icon--success-color'],
    'button-width': [0, 6, 'slide-verify-button-size', '.wd-slide-verify__button--size'],
    'disabled-opacity': [2, 7, '', '.wd-slide-verify--disabled'],
    radius: [2, 4],
    'root-background': [2, 0, 'slide-verify-bg', '.wd-slide-verify--bg'],
    'success-size-font-size': [1, 8, 'slide-verify-success-icon-size', '.wd-slide-verify__button-icon--success-size'],
    'success-size-height': [1, 3, 'slide-verify-success-icon-size', '.wd-slide-verify__button-icon--success-size'],
    'success-size-width': [1, 6, 'slide-verify-success-icon-size', '.wd-slide-verify__button-icon--success-size'],
    'success-text-color': [3, 2, '', '.wd-slide-verify__track-text-inner--color'],
    'text-color': [4, 2, '', '.wd-slide-verify__text-inner--color'],
    'text-font-size': [4, 8, '', '.wd-slide-verify__text-inner--font-size'],
    'text-line-height': [4, 9, '', '.wd-slide-verify__text-inner--line-height'],
    'track-bg': [5, 0, '', '.wd-slide-verify__track--bg'],
    'track-radius': [5, 4, 'slide-verify-radius', '.wd-slide-verify__track--radius']
  }
)
