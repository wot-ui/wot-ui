import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'range-item-line-color': {
      token: 'datetime-picker-range-item-line-color',
      property: 'border-bottom-color',
      consumer: 'datetime-picker.range-item-active'
    },
    'range-item-line-placeholder-color': {
      token: 'datetime-picker-range-item-line-placeholder-color',
      property: 'border-bottom-color',
      consumer: 'datetime-picker.range-item-placeholder'
    },
    'range-separator-color': {
      token: 'datetime-picker-range-separator-color',
      property: 'background-color',
      consumer: 'datetime-picker.range-separator'
    }
  }
})
