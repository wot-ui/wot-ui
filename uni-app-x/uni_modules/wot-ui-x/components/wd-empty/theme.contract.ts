import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'icon-font-size': { token: 'empty-icon-size', property: 'font-size', consumer: 'empty.icon' }
  }
})
