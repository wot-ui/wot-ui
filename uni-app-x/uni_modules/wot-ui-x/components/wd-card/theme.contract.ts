import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'margin-horizontal-left': { token: 'card-margin-horizontal', property: 'margin-left', consumer: 'card.root' },
    'margin-horizontal-right': { token: 'card-margin-horizontal', property: 'margin-right', consumer: 'card.root' },
    'content-border-color': {
      token: 'card-content-border-color',
      property: 'background-color',
      consumer: 'card.border'
    },
    'footer-border-color': {
      token: 'card-footer-border-color',
      property: 'background-color',
      consumer: 'card.border'
    }
  }
})
