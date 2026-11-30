import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'bar-background': {
      token: 'loading-color-main',
      property: 'background-color',
      consumer: 'loading.spinner',
      concreteOnly: true
    },
    'dot-background': {
      token: 'loading-color-main',
      property: 'background-color',
      consumer: 'loading.dot',
      concreteOnly: true
    },
    'wave-background': {
      token: 'loading-color-main',
      property: 'background-color',
      consumer: 'loading.wave',
      concreteOnly: true
    },
    'text-color': {
      token: 'loading-color-main',
      property: 'color',
      consumer: 'loading.text',
      concreteOnly: true
    },
    'spinner-width': { token: 'loading-size', property: 'width', consumer: 'loading.root' },
    'spinner-height': { token: 'loading-size', property: 'height', consumer: 'loading.root' },
    'spinner-duration': {
      token: 'loading-spinner-animation-duration',
      property: 'animation-duration',
      consumer: 'loading.spinner'
    },
    'dot-duration': {
      token: 'loading-spinner-animation-duration',
      property: 'animation-duration',
      consumer: 'loading.dot-duration'
    },
    'dot-delay': {
      token: 'loading-spinner-animation-duration',
      property: 'animation-delay',
      consumer: 'loading.dot-duration'
    },
    'dot-width': { token: 'loading-spinner-dots-dot-size', property: 'width', consumer: 'loading.dot' },
    'dot-height': { token: 'loading-spinner-dots-dot-size', property: 'height', consumer: 'loading.dot' },
    'dot-radius': { token: 'loading-spinner-dots-dot-radius', property: 'border-radius', consumer: 'loading.dot' },
    'bar-width': { token: 'loading-spinner-dot-width', property: 'width', consumer: 'loading.spinner' },
    'bar-height': { token: 'loading-spinner-dot-height', property: 'height', consumer: 'loading.spinner' },
    'bar-radius': { token: 'loading-spinner-dot-radius', property: 'border-radius', consumer: 'loading.spinner' },
    'wave-width': { token: 'loading-wave-bar-width', property: 'width', consumer: 'loading.wave' },
    'wave-height': { token: 'loading-wave-bar-height', property: 'height', consumer: 'loading.wave' },
    'wave-radius': { token: 'loading-wave-bar-radius', property: 'border-radius', consumer: 'loading.wave' },
    'wave-gap': { token: 'loading-wave-gap', property: 'margin-left', consumer: 'loading.wave' },
    'wave-duration': {
      token: 'loading-wave-animation-duration',
      property: 'animation-duration',
      consumer: 'loading.wave'
    },
    'text-spacing-left': {
      token: 'loading-text-spacing',
      property: 'margin-left',
      consumer: 'loading.text'
    },
    'text-spacing-top': { token: 'loading-text-spacing', property: 'margin-top', consumer: 'loading.text' }
  }
})
