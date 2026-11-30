import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'plain-bg': { token: 'search-plain-bg', property: 'background-color', consumer: 'search.root' },
    'block-bg': {
      token: 'search-input-bg',
      property: 'background-color',
      consumer: 'search.block'
    },
    'block-light-bg': {
      token: 'search-light-block-bg',
      property: 'background-color',
      consumer: 'search.block'
    },
    'block-plain-bg': {
      token: 'search-plain-block-bg',
      property: 'background-color',
      consumer: 'search.block'
    },
    'block-radius': {
      token: 'search-input-radius',
      property: 'border-radius',
      consumer: 'search.block'
    },
    'plain-block-border-color': {
      token: 'search-plain-block-border-color',
      property: 'border-color',
      consumer: 'search.block'
    },
    'cover-height': {
      token: 'search-input-height',
      property: 'height',
      consumer: 'search.cover'
    },
    'cover-line-height': {
      token: 'search-input-height',
      property: 'line-height',
      consumer: 'search.cover'
    },
    'cover-font-size': {
      token: 'search-input-font-size',
      property: 'font-size',
      consumer: 'search.cover'
    },
    'cover-radius': {
      token: 'search-input-radius',
      property: 'border-radius',
      consumer: 'search.cover'
    },
    'cover-icon-margin-right': {
      token: 'search-left-icon-margin-right',
      property: 'margin-right',
      consumer: 'search.cover-icon'
    },
    'left-icon-margin-right': {
      token: 'search-left-icon-margin-right',
      property: 'margin-right',
      consumer: 'search.left-icon'
    },
    'search-icon-font-size': {
      token: 'search-icon-size',
      property: 'font-size',
      consumer: 'search.icon'
    },
    'search-icon-width': {
      token: 'search-icon-size',
      property: 'width',
      consumer: 'search.icon'
    },
    'search-icon-height': {
      token: 'search-icon-size',
      property: 'height',
      consumer: 'search.icon'
    },
    'clear-icon-font-size': {
      token: 'search-clear-icon-size',
      property: 'font-size',
      consumer: 'search.clear-icon'
    },
    'clear-icon-width': {
      token: 'search-clear-icon-size',
      property: 'width',
      consumer: 'search.clear-icon'
    },
    'clear-icon-height': {
      token: 'search-clear-icon-size',
      property: 'height',
      consumer: 'search.clear-icon'
    },
    'input-height': {
      token: 'search-input-height',
      property: 'height',
      consumer: 'search.input'
    },
    'input-font-size': {
      token: 'search-input-font-size',
      property: 'font-size',
      consumer: 'search.input'
    }
  }
})
