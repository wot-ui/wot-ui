import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'root-background': {
      token: 'picker-view-bg',
      property: 'background-color',
      consumer: 'picker-view.root',
      concreteOnly: true
    },
    'mask-bg': { token: 'picker-view-mask-bg', property: 'background-image', consumer: 'picker-view.mask' },
    'mask-start-color': { token: 'picker-view-mask-start-color', property: 'color', consumer: 'picker-view.mask' },
    'mask-end-color': { token: 'picker-view-mask-end-color', property: 'color', consumer: 'picker-view.mask' }
  }
})
