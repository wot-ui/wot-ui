import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'wrapper-color': { token: 'sort-button-color', property: 'color', consumer: 'sort-button.wrapper' },
    'text-color': { token: 'sort-button-color', property: 'color', consumer: 'sort-button.text' },
    'text-color-active': {
      token: 'sort-button-color-active',
      property: 'color',
      consumer: 'sort-button.text'
    },
    'text-font-weight-active': {
      token: 'sort-button-font-weight-active',
      property: 'font-weight',
      consumer: 'sort-button.text'
    },
    'wrapper-font-size': {
      token: 'sort-button-text-font-size',
      property: 'font-size',
      consumer: 'sort-button.wrapper'
    },
    'text-font-size': {
      token: 'sort-button-text-font-size',
      property: 'font-size',
      consumer: 'sort-button.text'
    },
    'wrapper-line-height': {
      token: 'sort-button-text-line-height',
      property: 'line-height',
      consumer: 'sort-button.wrapper'
    },
    'text-line-height': {
      token: 'sort-button-text-line-height',
      property: 'line-height',
      consumer: 'sort-button.text'
    },
    'line-color': { token: 'sort-button-line-color', property: 'background-color', consumer: 'sort-button.line' },
    'up-icon-color': { token: 'sort-button-icon-color', property: 'color', consumer: 'sort-button.icon' },
    'down-icon-color': { token: 'sort-button-icon-color', property: 'color', consumer: 'sort-button.icon' },
    'up-icon-color-active': {
      token: 'sort-button-icon-color-active',
      property: 'color',
      consumer: 'sort-button.icon'
    },
    'down-icon-color-active': {
      token: 'sort-button-icon-color-active',
      property: 'color',
      consumer: 'sort-button.icon'
    }
  }
})
