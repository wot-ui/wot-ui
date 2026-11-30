import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'dot-height': { token: 'badge-dot-size', property: 'height', consumer: 'badge.content' },
    'dot-width': { token: 'badge-dot-size', property: 'width', consumer: 'badge.content' },
    'dot-min-width': { token: 'badge-dot-size', property: 'min-width', consumer: 'badge.content' },
    'min-width': { token: 'badge-min-width', property: 'min-width', consumer: 'badge.content' }
  }
})
