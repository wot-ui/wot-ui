import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    bg: { token: 'avatar-bg', property: 'background-color', consumer: 'avatar.root' }
  }
})
