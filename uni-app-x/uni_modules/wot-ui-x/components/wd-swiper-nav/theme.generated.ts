// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const swiperNavTheme = {
  'btn-bg': { token: 'swiper-nav-btn-bg', consumer: 'swiper-nav.btn', property: 'background-color', selector: '.wd-swiper-nav__btn' },
  'btn-border-radius': {
    token: 'swiper-nav-btn-border-radius',
    consumer: 'swiper-nav.btn',
    property: 'border-radius',
    selector: '.wd-swiper-nav__btn'
  },
  'btn-height': { token: 'swiper-nav-btn-size', consumer: 'swiper-nav.btn', property: 'height', selector: '.wd-swiper-nav__btn' },
  'btn-left': { token: 'swiper-nav-btn-spacing', consumer: 'swiper-nav.btn', property: 'left', selector: '.wd-swiper-nav__btn--prev' },
  'btn-right': { token: 'swiper-nav-btn-spacing', consumer: 'swiper-nav.btn', property: 'right', selector: '.wd-swiper-nav__btn--next' },
  'btn-width': { token: 'swiper-nav-btn-size', consumer: 'swiper-nav.btn', property: 'width', selector: '.wd-swiper-nav__btn' },
  'dots-bar-radius': {
    token: 'swiper-nav-dot-border-radius',
    consumer: 'swiper-nav.dot',
    property: 'border-radius',
    selector: '.wd-swiper-nav__item--dots-bar'
  },
  'dots-radius': {
    token: 'swiper-nav-dot-border-radius',
    consumer: 'swiper-nav.dot',
    property: 'border-radius',
    selector: '.wd-swiper-nav__item--dots'
  },
  'fraction-border-radius': {
    token: 'swiper-nav-fraction-border-radius',
    consumer: 'swiper-nav.root',
    property: 'border-radius',
    selector: '.wd-swiper-nav--fraction'
  },
  'fraction-color': {
    token: 'swiper-nav-fraction-color',
    consumer: 'swiper-nav.fraction',
    property: 'color',
    selector: '.wd-swiper-nav__fraction-text'
  },
  'fraction-font-size': {
    token: 'swiper-nav-fraction-font-size',
    consumer: 'swiper-nav.fraction',
    property: 'font-size',
    selector: '.wd-swiper-nav__fraction-text'
  },
  'fraction-line-height': {
    token: 'swiper-nav-fraction-line-height',
    consumer: 'swiper-nav.fraction',
    property: 'line-height',
    selector: '.wd-swiper-nav__fraction-text'
  }
} as const satisfies ThemeRoleMap
