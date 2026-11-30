import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'close-margin-top': { token: 'popup-close-margin', property: 'top', consumer: 'popup.close-position' },
    'close-margin-right': { token: 'popup-close-margin', property: 'right', consumer: 'popup.close-position' },
    'close-font-size': { token: 'popup-close-size', property: 'font-size', consumer: 'popup.close' },
    'radius-top-left': { token: 'popup-radius', property: 'border-top-left-radius', consumer: 'popup.panel' },
    'radius-top-right': { token: 'popup-radius', property: 'border-top-right-radius', consumer: 'popup.panel' },
    'radius-bottom-left': {
      token: 'popup-radius',
      property: 'border-bottom-left-radius',
      consumer: 'popup.panel'
    },
    'radius-bottom-right': {
      token: 'popup-radius',
      property: 'border-bottom-right-radius',
      consumer: 'popup.panel'
    }
  }
})
