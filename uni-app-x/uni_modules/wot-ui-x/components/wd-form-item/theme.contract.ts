import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'disabled-label': { token: 'form-item-disabled-color', property: 'color', consumer: 'form-item.label' },
    'disabled-value': { token: 'form-item-disabled-color', property: 'color', consumer: 'form-item.value' },
    'disabled-placeholder': { token: 'form-item-disabled-color', property: 'color', consumer: 'form-item.placeholder' }
  }
})
