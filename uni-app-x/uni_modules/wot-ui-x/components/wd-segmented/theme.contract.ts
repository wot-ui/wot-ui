import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'divider-width': { token: 'segmented-border-width', property: 'width', consumer: 'segmented.divider' },
    'divider-color': {
      token: 'segmented-outline-border-color',
      property: 'background-color',
      consumer: 'segmented.divider'
    },
    'item-radius': { token: 'segmented-radius', property: 'border-radius', consumer: 'segmented.item' },
    'slider-radius': { token: 'segmented-radius', property: 'border-radius', consumer: 'segmented.slider' },
    radius: { token: 'segmented-radius', property: 'border-radius', consumer: 'segmented.root' },
    'border-width': { token: 'segmented-border-width', property: 'border-width', consumer: 'segmented.root' },
    'outline-border-color': {
      token: 'segmented-outline-border-color',
      property: 'border-color',
      consumer: 'segmented.root'
    }
  }
})
