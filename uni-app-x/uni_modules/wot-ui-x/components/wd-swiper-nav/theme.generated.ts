// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const swiperNavTheme = decodeThemeRoles(
  'swiper-nav-',
  '.wd-swiper-nav--',
  ['swiper-nav.btn', 'swiper-nav.dot', 'swiper-nav.root', 'swiper-nav.fraction'],
  ['background-color', 'border-radius', 'height', 'left', 'right', 'width', 'color', 'font-size', 'line-height'],
  {
    'btn-bg': [0, 0, '', '.wd-swiper-nav__btn'],
    'btn-border-radius': [0, 1, '', '.wd-swiper-nav__btn'],
    'btn-height': [0, 2, 'swiper-nav-btn-size', '.wd-swiper-nav__btn'],
    'btn-left': [0, 3, 'swiper-nav-btn-spacing', '.wd-swiper-nav__btn--prev'],
    'btn-right': [0, 4, 'swiper-nav-btn-spacing', '.wd-swiper-nav__btn--next'],
    'btn-width': [0, 5, 'swiper-nav-btn-size', '.wd-swiper-nav__btn'],
    'dots-bar-radius': [1, 1, 'swiper-nav-dot-border-radius', '.wd-swiper-nav__item--dots-bar'],
    'dots-radius': [1, 1, 'swiper-nav-dot-border-radius', '.wd-swiper-nav__item--dots'],
    'fraction-border-radius': [2, 1, '', '.wd-swiper-nav--fraction'],
    'fraction-color': [3, 6, '', '.wd-swiper-nav__fraction-text'],
    'fraction-font-size': [3, 7, '', '.wd-swiper-nav__fraction-text'],
    'fraction-line-height': [3, 8, '', '.wd-swiper-nav__fraction-text']
  }
)
