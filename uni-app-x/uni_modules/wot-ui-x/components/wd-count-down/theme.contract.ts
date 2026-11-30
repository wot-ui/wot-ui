import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'root-color': { token: 'count-down-text-color', property: 'color', consumer: 'count-down.root' },
    'root-font-size': { token: 'count-down-font-size', property: 'font-size', consumer: 'count-down.root' },
    'root-line-height': { token: 'count-down-line-height', property: 'line-height', consumer: 'count-down.root' },
    'text-color': { token: 'count-down-text-color', property: 'color', consumer: 'count-down.text' },
    'text-font-size': { token: 'count-down-font-size', property: 'font-size', consumer: 'count-down.text' },
    'text-line-height': { token: 'count-down-line-height', property: 'line-height', consumer: 'count-down.text' }
  }
})
