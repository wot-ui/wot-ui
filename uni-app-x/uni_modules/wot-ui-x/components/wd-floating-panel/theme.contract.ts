import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'bg-root': { token: 'floating-panel-bg', property: 'background-color', consumer: 'floating-panel.root' },
    'bg-background': { token: 'floating-panel-bg', property: 'background-color', consumer: 'floating-panel.background' },
    'radius-top-left': {
      token: 'floating-panel-radius',
      property: 'border-top-left-radius',
      consumer: 'floating-panel.root'
    },
    'radius-top-right': {
      token: 'floating-panel-radius',
      property: 'border-top-right-radius',
      consumer: 'floating-panel.root'
    }
  }
})
