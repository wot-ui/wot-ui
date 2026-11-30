import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'circle-width': { token: 'skeleton-circle-height', property: 'width', consumer: 'skeleton.col' },
    'circle-height': { token: 'skeleton-circle-height', property: 'height', consumer: 'skeleton.col' }
  }
})
