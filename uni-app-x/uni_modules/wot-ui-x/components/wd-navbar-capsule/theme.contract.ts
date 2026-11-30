import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    radius: { token: 'navbar-capsule-radius', property: 'border-radius', consumer: 'navbar-capsule.root' },
    'border-radius': { token: 'navbar-capsule-radius', property: 'border-radius', consumer: 'navbar-capsule.border' },
    'border-width': {
      token: 'navbar-capsule-border-width',
      property: 'border-width',
      consumer: 'navbar-capsule.border'
    },
    'separator-width': {
      token: 'navbar-capsule-sperator-width',
      property: 'width',
      consumer: 'navbar-capsule.separator'
    },
    'separator-height': {
      token: 'navbar-capsule-sperator-height',
      property: 'height',
      consumer: 'navbar-capsule.separator'
    },
    'separator-color': {
      token: 'navbar-capsule-sperator-color',
      property: 'background-color',
      consumer: 'navbar-capsule.separator'
    }
  }
})
