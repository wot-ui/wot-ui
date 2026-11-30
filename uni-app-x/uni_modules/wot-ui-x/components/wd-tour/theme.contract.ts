import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'popover-max-width': { token: 'tour-popover-max-width', property: 'max-width', consumer: 'tour.popover' },
    'popover-min-width': { token: 'tour-popover-min-width', property: 'min-width', consumer: 'tour.popover' }
  }
})
