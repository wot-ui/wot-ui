import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'root-color': { token: 'index-anchor-color', property: 'color', consumer: 'index-anchor.root' },
    'root-font-size': { token: 'index-anchor-font-size', property: 'font-size', consumer: 'index-anchor.root' },
    'text-color': { token: 'index-anchor-color', property: 'color', consumer: 'index-anchor.text' },
    'text-font-size': { token: 'index-anchor-font-size', property: 'font-size', consumer: 'index-anchor.text' }
  }
})
