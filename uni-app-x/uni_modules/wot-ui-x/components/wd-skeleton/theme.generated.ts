// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const skeletonTheme = decodeThemeRoles(
  'skeleton-',
  '.wd-skeleton--',
  ['skeleton.flashed', 'skeleton.gradient', 'skeleton.col', 'skeleton.row'],
  ['background-color', 'opacity', 'border-radius', 'height', 'width', 'margin-bottom'],
  {
    'animation-flashed': [0, 0, '', '.wd-skeleton__flashed'],
    'animation-flashed-opacity': [0, 1, '', '.wd-skeleton__flashed-layer'],
    'animation-gradient': [1, 0, '', '.wd-skeleton__gradient'],
    'circle-border-radius': [2, 2, '', '.wd-skeleton--type-circle'],
    'circle-height': [2, 3, '', '.wd-skeleton--type-circle'],
    'circle-width': [2, 4, 'skeleton-circle-height', '.wd-skeleton--type-circle'],
    'col-bg': [2, 0, '', '.wd-skeleton__col'],
    'rect-border-radius': [2, 2, '', '.wd-skeleton--type-rect'],
    'rect-height': [2, 3, '', '.wd-skeleton--type-rect'],
    'row-margin-bottom': [3, 5, '', '.wd-skeleton__row'],
    'text-border-radius': [2, 2, '', '.wd-skeleton--type-text'],
    'text-height': [2, 3, '', '.wd-skeleton--type-text']
  }
)
