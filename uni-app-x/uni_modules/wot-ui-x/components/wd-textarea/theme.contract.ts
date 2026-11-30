import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'inner-disabled-color': { token: 'textarea-disabled-color', property: 'color', consumer: 'textarea.text' },
    'inner-error-color': { token: 'textarea-error-color', property: 'color', consumer: 'textarea.text' },
    'placeholder-disabled-color': {
      token: 'textarea-disabled-color',
      property: 'color',
      consumer: 'textarea.placeholder'
    },
    'icon-font-size': { token: 'textarea-icon-font-size', property: 'font-size', consumer: 'textarea.icon' },
    'prefix-margin': { token: 'textarea-icon-margin', property: 'margin-right', consumer: 'textarea.icon-gap' },
    'clear-margin': { token: 'textarea-icon-margin', property: 'margin-left', consumer: 'textarea.icon-gap' },
    'inner-min-height': { token: 'textarea-inner-min-height', property: 'min-height', consumer: 'textarea.text' }
  }
})
