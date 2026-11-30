import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    border: { token: 'signature-border', property: 'border', consumer: 'signature.content' }
  }
})
