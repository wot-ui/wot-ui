import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'nav-width': { token: 'pagination-nav-width', property: 'min-width', consumer: 'pagination.nav' },
    'size-separator-margin': {
      token: 'pagination-size-separator-margin',
      property: 'margin',
      consumer: 'pagination.size'
    },
    'size-color-separator': { token: 'pagination-size-color', property: 'color', consumer: 'pagination.size' },
    'size-color-total': { token: 'pagination-size-color', property: 'color', consumer: 'pagination.size' },
    'size-font-size-current': { token: 'pagination-size-font-size', property: 'font-size', consumer: 'pagination.size' },
    'size-font-size-separator': { token: 'pagination-size-font-size', property: 'font-size', consumer: 'pagination.size' },
    'size-font-size-total': { token: 'pagination-size-font-size', property: 'font-size', consumer: 'pagination.size' },
    'size-line-height-current': { token: 'pagination-size-line-height', property: 'line-height', consumer: 'pagination.size' },
    'size-line-height-separator': { token: 'pagination-size-line-height', property: 'line-height', consumer: 'pagination.size' },
    'size-line-height-total': { token: 'pagination-size-line-height', property: 'line-height', consumer: 'pagination.size' }
  }
})
