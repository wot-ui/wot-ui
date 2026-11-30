import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'title-font-size': { token: 'cell-group-title-font-size', property: 'font-size', consumer: 'cell-group.title' },
    'title-text-font-size': { token: 'cell-group-title-font-size', property: 'font-size', consumer: 'cell-group.title' },
    'title-color': { token: 'cell-group-title-color', property: 'color', consumer: 'cell-group.title' },
    'title-text-color': { token: 'cell-group-title-color', property: 'color', consumer: 'cell-group.title' },
    'title-font-weight': { token: 'cell-group-font-weight', property: 'font-weight', consumer: 'cell-group.title' },
    'title-text-font-weight': { token: 'cell-group-font-weight', property: 'font-weight', consumer: 'cell-group.title' }
  }
})
