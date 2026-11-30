import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    bg: { token: 'calendar-bg', property: 'background-color', consumer: 'calendar.tabs' },
    'range-item-line-color': {
      token: 'calendar-range-item-line-color',
      property: 'border-bottom-color',
      consumer: 'calendar.range-item'
    },
    'range-item-line-color-placeholder': {
      token: 'calendar-range-item-line-color-placeholder',
      property: 'border-bottom-color',
      consumer: 'calendar.range-item-placeholder'
    },
    'range-separator-color': {
      token: 'calendar-range-separator-color',
      property: 'background-color',
      consumer: 'calendar.range-separator'
    },
    'confirm-border-color': {
      token: 'calendar-confirm-border-color',
      property: 'border-top-color',
      consumer: 'calendar.confirm'
    }
  }
})
