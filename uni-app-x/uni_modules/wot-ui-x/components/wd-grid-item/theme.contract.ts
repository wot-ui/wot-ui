import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'border-bg': { token: 'grid-item-border-color', property: 'background-color', consumer: 'grid-item.border' },
    'border-color': { token: 'grid-item-border-color', property: 'border-color', consumer: 'grid-item.border' },
    'border-width': { token: 'grid-item-border-width', property: 'border-width', consumer: 'grid-item.border' },
    'border-height': { token: 'grid-item-border-width', property: 'height', consumer: 'grid-item.border' },
    'border-thickness': { token: 'grid-item-border-width', property: 'width', consumer: 'grid-item.border' },
    'spacing-left': { token: 'grid-item-text-spacing', property: 'margin-left', consumer: 'grid-item.spacing' },
    'spacing-right': { token: 'grid-item-text-spacing', property: 'margin-right', consumer: 'grid-item.spacing' },
    'spacing-top': { token: 'grid-item-text-spacing', property: 'margin-top', consumer: 'grid-item.spacing' },
    'spacing-bottom': { token: 'grid-item-text-spacing', property: 'margin-bottom', consumer: 'grid-item.spacing' }
  }
})
