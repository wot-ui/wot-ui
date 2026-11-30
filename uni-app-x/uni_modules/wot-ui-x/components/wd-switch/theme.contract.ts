import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'color-active-bg': { token: 'switch-color-active-bg', property: 'background-color', consumer: 'switch.inner' },
    'spacing-text-left': { token: 'switch-spacing', property: 'margin-left', consumer: 'switch.text' },
    'spacing-text-right': { token: 'switch-spacing', property: 'margin-right', consumer: 'switch.text' },
    'spacing-content-icon-left': { token: 'switch-spacing', property: 'margin-left', consumer: 'switch.content-icon' },
    'spacing-content-icon-right': { token: 'switch-spacing', property: 'margin-right', consumer: 'switch.content-icon' },
    'transition-duration-inner': {
      token: 'switch-transition-duration',
      property: 'transition',
      consumer: 'switch.inner'
    },
    'transition-duration-action': {
      token: 'switch-transition-duration',
      property: 'transition-duration',
      consumer: 'switch.action'
    },
    disabled: { token: 'switch-disabled', property: 'opacity', consumer: 'switch.root' },
    'radius-action': { token: 'switch-radius-action', property: 'border-radius', consumer: 'switch.action' },
    'radius-action-full': {
      token: 'switch-radius-action-full',
      property: 'border-radius',
      consumer: 'switch.action'
    },
    'radius-full': { token: 'switch-radius-full', property: 'border-radius', consumer: 'switch.inner' }
  }
})
