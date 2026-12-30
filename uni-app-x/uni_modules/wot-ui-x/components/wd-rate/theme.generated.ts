// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const rateTheme = decodeThemeRoles(
  'rate-',
  '.wd-rate--',
  ['rate.icon', 'rate.root', 'rate.item', 'rate.size'],
  ['color', 'opacity', 'margin-right', 'font-size', 'height', 'line-height', 'width'],
  {
    'active-color': [0, 0, '', '.wd-rate__icon--active-color'],
    color: [0, 0, '', '.wd-rate__icon--color'],
    'disabled-opacity': [1, 1],
    'item-space': [2, 2, '', '.wd-rate__item--space'],
    'size-font-size': [3, 3, 'rate-size', '.wd-rate__size-probe'],
    'size-height': [3, 4, 'rate-size', '.wd-rate__size-probe'],
    'size-line-height': [3, 5, 'rate-size', '.wd-rate__size-probe'],
    'size-width': [3, 6, 'rate-size', '.wd-rate__size-probe']
  }
)
