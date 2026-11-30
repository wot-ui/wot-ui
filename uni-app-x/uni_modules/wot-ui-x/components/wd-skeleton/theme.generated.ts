// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const skeletonTheme = {
  'animation-flashed': {
    token: 'skeleton-animation-flashed',
    consumer: 'skeleton.flashed',
    property: 'background-color',
    selector: '.wd-skeleton__flashed'
  },
  'animation-flashed-opacity': {
    token: 'skeleton-animation-flashed-opacity',
    consumer: 'skeleton.flashed',
    property: 'opacity',
    selector: '.wd-skeleton__flashed-layer'
  },
  'animation-gradient': {
    token: 'skeleton-animation-gradient',
    consumer: 'skeleton.gradient',
    property: 'background-color',
    selector: '.wd-skeleton__gradient'
  },
  'circle-border-radius': {
    token: 'skeleton-circle-border-radius',
    consumer: 'skeleton.col',
    property: 'border-radius',
    selector: '.wd-skeleton--type-circle'
  },
  'circle-height': { token: 'skeleton-circle-height', consumer: 'skeleton.col', property: 'height', selector: '.wd-skeleton--type-circle' },
  'circle-width': { token: 'skeleton-circle-height', consumer: 'skeleton.col', property: 'width', selector: '.wd-skeleton--type-circle' },
  'col-bg': { token: 'skeleton-col-bg', consumer: 'skeleton.col', property: 'background-color', selector: '.wd-skeleton__col' },
  'rect-border-radius': {
    token: 'skeleton-rect-border-radius',
    consumer: 'skeleton.col',
    property: 'border-radius',
    selector: '.wd-skeleton--type-rect'
  },
  'rect-height': { token: 'skeleton-rect-height', consumer: 'skeleton.col', property: 'height', selector: '.wd-skeleton--type-rect' },
  'row-margin-bottom': { token: 'skeleton-row-margin-bottom', consumer: 'skeleton.row', property: 'margin-bottom', selector: '.wd-skeleton__row' },
  'text-border-radius': {
    token: 'skeleton-text-border-radius',
    consumer: 'skeleton.col',
    property: 'border-radius',
    selector: '.wd-skeleton--type-text'
  },
  'text-height': { token: 'skeleton-text-height', consumer: 'skeleton.col', property: 'height', selector: '.wd-skeleton--type-text' }
} as const satisfies ThemeRoleMap
