import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'current-width': {
      token: 'index-bar-current-index-size',
      property: 'width',
      consumer: 'index-bar.current'
    },
    'current-height': {
      token: 'index-bar-current-index-size',
      property: 'height',
      consumer: 'index-bar.current'
    },
    'current-font-size': {
      token: 'index-bar-current-index-font-size',
      property: 'font-size',
      consumer: 'index-bar.current'
    },
    'current-color': {
      token: 'index-bar-current-index-color',
      property: 'color',
      consumer: 'index-bar.current'
    },
    'current-bg': {
      token: 'index-bar-current-index-bg',
      property: 'background-color',
      consumer: 'index-bar.current'
    },
    'current-z-index': {
      token: 'index-bar-current-index-z-index',
      property: 'z-index',
      consumer: 'index-bar.current'
    },
    'current-text-font-size': {
      token: 'index-bar-current-index-font-size',
      property: 'font-size',
      consumer: 'index-bar.current-text'
    },
    'current-text-color': {
      token: 'index-bar-current-index-color',
      property: 'color',
      consumer: 'index-bar.current-text'
    },
    'index-radius': {
      token: 'index-bar-index-border-radius',
      property: 'border-radius',
      consumer: 'index-bar.index'
    },
    'index-height': { token: 'index-bar-index-height', property: 'height', consumer: 'index-bar.index' },
    'index-text-font-size': {
      token: 'index-bar-index-font-size',
      property: 'font-size',
      consumer: 'index-bar.index-text'
    },
    'index-text-line-height': {
      token: 'index-bar-index-height',
      property: 'line-height',
      consumer: 'index-bar.index-text'
    },
    'index-text-font-weight': {
      token: 'index-bar-index-font-weight',
      property: 'font-weight',
      consumer: 'index-bar.index-text'
    },
    'index-text-color': {
      token: 'index-bar-index-color',
      property: 'color',
      consumer: 'index-bar.index-text'
    }
  }
})
