import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    bg: { token: 'backtop-bg', property: 'background-color', consumer: 'backtop.root' },
    color: { token: 'backtop-color', property: 'color', consumer: 'backtop.root' },
    'icon-size': { token: 'backtop-icon-size', property: 'font-size', consumer: 'backtop.icon' }
  }
})
