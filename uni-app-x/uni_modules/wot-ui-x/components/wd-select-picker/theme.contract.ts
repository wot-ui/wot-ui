import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'active-label-color': {
      token: 'select-picker-text-active-color',
      property: 'color',
      consumer: 'select-picker.label-active',
      concreteOnly: true
    },
    'viewport-height': {
      token: 'select-picker-wrapper-max-height',
      property: 'height',
      consumer: 'select-picker.viewport'
    },
    'wrapper-padding-left': {
      token: 'select-picker-wrapper-padding-horizontal',
      property: 'padding-left',
      consumer: 'select-picker.wrapper'
    },
    'wrapper-padding-right': {
      token: 'select-picker-wrapper-padding-horizontal',
      property: 'padding-right',
      consumer: 'select-picker.wrapper'
    },
    'content-opacity': {
      token: 'select-picker-loading-opacity',
      property: 'opacity',
      consumer: 'select-picker.content'
    },
    'footer-border-color': {
      token: 'select-picker-footer-border-color',
      property: 'border-top-color',
      consumer: 'select-picker.footer'
    }
  }
})
