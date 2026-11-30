import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'arrow-font-size': { token: 'collapse-item-arrow-size', property: 'font-size', consumer: 'collapse-item.icon' },
    'body-padding': { token: 'collapse-item-body-padding', property: 'padding', consumer: 'collapse-item.body' }
  }
})
