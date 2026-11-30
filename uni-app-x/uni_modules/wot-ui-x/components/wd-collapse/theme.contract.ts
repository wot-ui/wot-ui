import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'arrow-font-size': { token: 'collapse-arrow-size', property: 'font-size', consumer: 'collapse.icon' }
  }
})
