import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'nav-line-height': { token: 'tabs-nav-line-height', property: 'height', consumer: 'tabs.line' }
  }
})
