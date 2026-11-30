import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'size-width': { token: 'rate-size', property: 'width', consumer: 'rate.size' },
    'size-height': { token: 'rate-size', property: 'height', consumer: 'rate.size' },
    'size-font-size': { token: 'rate-size', property: 'font-size', consumer: 'rate.size' },
    'size-line-height': { token: 'rate-size', property: 'line-height', consumer: 'rate.size' }
  }
})
