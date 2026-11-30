import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'loading-bg': { token: 'img-loading-bg', property: 'background-color', consumer: 'img.placeholder' }
  }
})
