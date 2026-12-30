// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const loadingTheme = decodeThemeRoles(
  'loading-',
  '.wd-loading--',
  ['loading.spinner', 'loading.dot', 'loading.dot-duration', 'loading.root', 'loading.text', 'loading.wave'],
  [
    'background-color',
    'height',
    'border-radius',
    'width',
    'animation-delay',
    'animation-duration',
    'padding',
    'color',
    'font-size',
    'line-height',
    'margin-left',
    'margin-top'
  ],
  {
    'bar-background': [0, 0, 'loading-color-main', '.wd-loading__bar--color'],
    'bar-height': [0, 1, 'loading-spinner-dot-height', '.wd-loading__bar--height'],
    'bar-radius': [0, 2, 'loading-spinner-dot-radius', '.wd-loading__bar--radius'],
    'bar-width': [0, 3, 'loading-spinner-dot-width', '.wd-loading__bar--width'],
    'dot-background': [1, 0, 'loading-color-main', '.wd-loading__dot--color'],
    'dot-delay': [2, 4, 'loading-spinner-animation-duration', '.wd-loading__dot-duration-probe'],
    'dot-duration': [2, 5, 'loading-spinner-animation-duration', '.wd-loading__dot-duration-probe'],
    'dot-height': [1, 1, 'loading-spinner-dots-dot-size', '.wd-loading__dot--size'],
    'dot-radius': [1, 2, 'loading-spinner-dots-dot-radius', '.wd-loading__dot--radius'],
    'dot-width': [1, 3, 'loading-spinner-dots-dot-size', '.wd-loading__dot--size'],
    'spinner-duration': [0, 5, 'loading-spinner-animation-duration', '.wd-loading__spinner-duration-probe'],
    'spinner-height': [3, 1, 'loading-size', '.wd-loading__spinner--size'],
    'spinner-padding': [3, 6, '', '.wd-loading__spinner--padding'],
    'spinner-width': [3, 3, 'loading-size', '.wd-loading__spinner--size'],
    'text-color': [4, 7, 'loading-color-main', '.wd-loading__text--color'],
    'text-font-size': [4, 8, '', '.wd-loading__text--font-size'],
    'text-line-height': [4, 9, '', '.wd-loading__text--line-height'],
    'text-spacing-left': [4, 10, 'loading-text-spacing', '.wd-loading__text--spacing-left'],
    'text-spacing-top': [4, 11, 'loading-text-spacing', '.wd-loading__text--spacing-top'],
    'wave-background': [5, 0, 'loading-color-main', '.wd-loading__wave-bar--color'],
    'wave-duration': [5, 5, 'loading-wave-animation-duration', '.wd-loading__wave-duration-probe'],
    'wave-gap': [5, 10, '', '.wd-loading__wave-bar--gap'],
    'wave-height': [5, 1, 'loading-wave-bar-height', '.wd-loading__wave-bar--height'],
    'wave-radius': [5, 2, 'loading-wave-bar-radius', '.wd-loading__wave-bar--radius'],
    'wave-width': [5, 3, 'loading-wave-bar-width', '.wd-loading__wave-bar--width']
  }
)
