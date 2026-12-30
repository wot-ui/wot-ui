// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const inputNumberTheme = decodeThemeRoles(
  'input-number-',
  '.wd-input-number--',
  ['input-number.action', 'input-number.divider', 'input-number.inner', 'input-number.input', 'input-number.action-line'],
  [
    'background-color',
    'border-color',
    'opacity',
    'width',
    'height',
    'padding',
    'color',
    'font-size',
    'border-bottom-right-radius',
    'border-top-right-radius',
    'border-bottom-left-radius',
    'border-top-left-radius'
  ],
  {
    'action-bg': [0, 0, '', '.wd-input-number__action--bg'],
    'action-border': [0, 1, 'input-number-border-color', '.wd-input-number__action--border'],
    'action-opacity': [0, 2, 'input-number-disabled-opacity', '.wd-input-number__action--opacity'],
    'action-primary-bg': [0, 0, '', '.wd-input-number__action--primary-bg'],
    'divider-bg': [1, 0, 'input-number-action-divider-bg', '.wd-input-number__action-divider--bg'],
    'divider-split-bg': [1, 0, 'input-number-action-divider-split-bg', '.wd-input-number__action-divider--split-bg'],
    'divider-width': [1, 3, 'input-number-action-divider-width', '.wd-input-number__action-divider--width'],
    'inner-bg': [2, 0, 'input-number-input-bg', '.wd-input-number__inner--bg'],
    'inner-border': [2, 1, 'input-number-border-color', '.wd-input-number__inner--border'],
    'inner-height': [2, 4, 'input-number-input-height', '.wd-input-number__inner--height'],
    'inner-padding': [2, 5, 'input-number-input-padding', '.wd-input-number__inner--padding'],
    'input-color': [3, 6, '', '.wd-input-number__input--color'],
    'input-font-size': [3, 7, 'input-number-font-size', '.wd-input-number__input--font-size'],
    'input-width': [3, 3, '', '.wd-input-number__input--width'],
    'line-h-color': [4, 0, 'input-number-action-color', '.wd-input-number__line-h--color'],
    'line-h-disabled': [4, 0, 'input-number-action-disabled-color', '.wd-input-number__line-h--disabled'],
    'line-h-primary': [4, 0, 'input-number-action-primary-color', '.wd-input-number__line-h--primary'],
    'line-h-primary-sub': [4, 0, 'input-number-action-primary-sub-color', '.wd-input-number__line-h--primary-sub'],
    'line-v-color': [4, 0, 'input-number-action-color', '.wd-input-number__line-v--color'],
    'line-v-disabled': [4, 0, 'input-number-action-disabled-color', '.wd-input-number__line-v--disabled'],
    'line-v-primary': [4, 0, 'input-number-action-primary-color', '.wd-input-number__line-v--primary'],
    'primary-sub-border': [0, 1, 'input-number-action-primary-sub-color', '.wd-input-number__action--primary-sub-border'],
    'radius-add-bottom-right': [0, 8, 'input-number-action-border-radius', '.wd-input-number__action--radius-add'],
    'radius-add-top-right': [0, 9, 'input-number-action-border-radius', '.wd-input-number__action--radius-add'],
    'radius-full-add-bottom-right': [0, 8, 'input-number-action-border-radius-full', '.wd-input-number__action--radius-full-add'],
    'radius-full-add-top-right': [0, 9, 'input-number-action-border-radius-full', '.wd-input-number__action--radius-full-add'],
    'radius-full-sub-bottom-left': [0, 10, 'input-number-action-border-radius-full', '.wd-input-number__action--radius-full-sub'],
    'radius-full-sub-top-left': [0, 11, 'input-number-action-border-radius-full', '.wd-input-number__action--radius-full-sub'],
    'radius-sub-bottom-left': [0, 10, 'input-number-action-border-radius', '.wd-input-number__action--radius-sub'],
    'radius-sub-top-left': [0, 11, 'input-number-action-border-radius', '.wd-input-number__action--radius-sub']
  }
)
