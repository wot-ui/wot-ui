// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const badgeTheme = decodeThemeRoles(
  'badge-',
  '.wd-badge--',
  ['badge.content', 'badge.text'],
  [
    'border-color',
    'border-radius',
    'color',
    'background-color',
    'height',
    'min-width',
    'width',
    'font-size',
    'font-weight',
    'line-height',
    'padding',
    'transform'
  ],
  {
    'border-color': [0, 0, '', '.wd-badge__content--border'],
    'border-radius': [0, 1, '', '.wd-badge__content'],
    'bubble-border-radius': [0, 1, '', '.wd-badge__content--bubble-border-radius'],
    color: [1, 2, '', '.wd-badge__text--color'],
    'danger-bg': [0, 3, '', '.wd-badge__content--danger-bg'],
    'dot-height': [0, 4, 'badge-dot-size', '.wd-badge__content--dot'],
    'dot-min-width': [0, 5, 'badge-dot-size', '.wd-badge__content--dot'],
    'dot-width': [0, 6, 'badge-dot-size', '.wd-badge__content--dot'],
    'font-size': [1, 7, '', '.wd-badge__text'],
    'font-weight': [1, 8, '', '.wd-badge__text'],
    height: [0, 4, '', '.wd-badge__content'],
    'info-bg': [0, 3, '', '.wd-badge__content--info-bg'],
    'info-color': [1, 2, '', '.wd-badge__text--info-color'],
    'line-height': [1, 9, '', '.wd-badge__text'],
    'min-width': [0, 5, '', '.wd-badge__content'],
    padding: [0, 10, '', '.wd-badge__content'],
    'primary-bg': [0, 3, '', '.wd-badge__content--primary-bg'],
    'square-border-radius': [0, 1, '', '.wd-badge__content--square-border-radius'],
    'success-bg': [0, 3, '', '.wd-badge__content--success-bg'],
    transform: [0, 11, '', '.wd-badge__content--wrapped'],
    'warning-bg': [0, 3, '', '.wd-badge__content--warning-bg']
  }
)
