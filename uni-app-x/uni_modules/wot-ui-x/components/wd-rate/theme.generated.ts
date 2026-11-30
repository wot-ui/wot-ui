// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const rateTheme = {
  'active-color': { token: 'rate-active-color', consumer: 'rate.icon', property: 'color', selector: '.wd-rate__icon--active-color' },
  color: { token: 'rate-color', consumer: 'rate.icon', property: 'color', selector: '.wd-rate__icon--color' },
  'disabled-opacity': { token: 'rate-disabled-opacity', consumer: 'rate.root', property: 'opacity', selector: '.wd-rate--disabled-opacity' },
  'item-space': { token: 'rate-item-space', consumer: 'rate.item', property: 'margin-right', selector: '.wd-rate__item--space' },
  'size-font-size': { token: 'rate-size', consumer: 'rate.size', property: 'font-size', selector: '.wd-rate__size-probe' },
  'size-height': { token: 'rate-size', consumer: 'rate.size', property: 'height', selector: '.wd-rate__size-probe' },
  'size-line-height': { token: 'rate-size', consumer: 'rate.size', property: 'line-height', selector: '.wd-rate__size-probe' },
  'size-width': { token: 'rate-size', consumer: 'rate.size', property: 'width', selector: '.wd-rate__size-probe' }
} as const satisfies ThemeRoleMap
