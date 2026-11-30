import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'inner-disabled-color': { token: 'input-disabled-color', property: 'color', consumer: 'input.text' },
    'inner-error-color': { token: 'input-error-color', property: 'color', consumer: 'input.text' },
    'placeholder-disabled-color': {
      token: 'input-disabled-color',
      property: 'color',
      consumer: 'input.placeholder'
    },
    'icon-font-size': { token: 'input-icon-font-size', property: 'font-size', consumer: 'input.icon' },
    'prefix-margin': { token: 'input-icon-margin', property: 'margin-right', consumer: 'input.icon-gap' },
    'action-margin': { token: 'input-icon-margin', property: 'margin-left', consumer: 'input.icon-gap' },
    'count-margin': { token: 'input-count-margin', property: 'margin-left', consumer: 'input.count' }
  }
})
