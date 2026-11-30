import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'title-color': { token: 'navbar-color', property: 'color', consumer: 'navbar.title' },
    'bar-z-index': { token: 'navbar-z-index', property: 'z-index', consumer: 'navbar.bar' }
  }
})
