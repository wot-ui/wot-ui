import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'root-background': {
      token: 'slide-verify-bg',
      property: 'background',
      consumer: 'slide-verify.root',
      concreteOnly: true
    },
    'button-color': {
      token: 'slide-verify-button-color',
      property: 'color',
      consumer: 'slide-verify.button-icon'
    },
    'button-success-color': {
      token: 'slide-verify-button-success-color',
      property: 'color',
      consumer: 'slide-verify.button-icon'
    },
    'success-size-font-size': {
      token: 'slide-verify-success-icon-size',
      property: 'font-size',
      consumer: 'slide-verify.button-icon'
    },
    'success-size-width': {
      token: 'slide-verify-success-icon-size',
      property: 'width',
      consumer: 'slide-verify.button-icon'
    },
    'success-size-height': {
      token: 'slide-verify-success-icon-size',
      property: 'height',
      consumer: 'slide-verify.button-icon'
    },
    'button-width': { token: 'slide-verify-button-size', property: 'width', consumer: 'slide-verify.button' },
    'button-height': { token: 'slide-verify-button-size', property: 'height', consumer: 'slide-verify.button' },
    'button-bg': { token: 'slide-verify-button-bg', property: 'background', consumer: 'slide-verify.button' },
    'track-bg': { token: 'slide-verify-track-bg', property: 'background', consumer: 'slide-verify.track' },
    radius: { token: 'slide-verify-radius', property: 'border-radius', consumer: 'slide-verify.root' },
    'track-radius': { token: 'slide-verify-radius', property: 'border-radius', consumer: 'slide-verify.track' },
    'button-radius': { token: 'slide-verify-radius', property: 'border-radius', consumer: 'slide-verify.button' }
  }
})
