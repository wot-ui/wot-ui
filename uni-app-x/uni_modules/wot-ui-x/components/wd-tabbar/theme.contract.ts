import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'round-margin-left': { token: 'tabbar-round-margin-horizontal', property: 'margin-left', consumer: 'tabbar.root' },
    'round-margin-right': { token: 'tabbar-round-margin-horizontal', property: 'margin-right', consumer: 'tabbar.root' }
  }
})
