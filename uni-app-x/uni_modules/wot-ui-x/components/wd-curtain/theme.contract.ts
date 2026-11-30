import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'inset-top': { token: 'curtain-content-close-inset', property: 'top', consumer: 'curtain.inset' },
    'inset-right': { token: 'curtain-content-close-inset', property: 'right', consumer: 'curtain.inset' }
  }
})
