import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'btn-width': { token: 'swiper-nav-btn-size', property: 'width', consumer: 'swiper-nav.btn' },
    'btn-height': { token: 'swiper-nav-btn-size', property: 'height', consumer: 'swiper-nav.btn' },
    'btn-left': { token: 'swiper-nav-btn-spacing', property: 'left', consumer: 'swiper-nav.btn' },
    'btn-right': { token: 'swiper-nav-btn-spacing', property: 'right', consumer: 'swiper-nav.btn' },
    'dots-radius': {
      token: 'swiper-nav-dot-border-radius',
      property: 'border-radius',
      consumer: 'swiper-nav.dot'
    },
    'dots-bar-radius': {
      token: 'swiper-nav-dot-border-radius',
      property: 'border-radius',
      consumer: 'swiper-nav.dot'
    }
  }
})
