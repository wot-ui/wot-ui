import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'header-text-color': { token: 'table-color', property: 'color', consumer: 'table.header-text' },
    'index-text-color': { token: 'table-color', property: 'color', consumer: 'table.index-text' },
    'header-text-font-size': { token: 'table-cell-font-size', property: 'font-size', consumer: 'table.header-text' },
    'index-text-font-size': { token: 'table-cell-font-size', property: 'font-size', consumer: 'table.index-text' }
  }
})
