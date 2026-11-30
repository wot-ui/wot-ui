import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'title-color-active': { token: 'tabbar-item-color-active', property: 'color', consumer: 'tabbar-item.title' },
    'title-color-inactive': { token: 'tabbar-item-color-inactive', property: 'color', consumer: 'tabbar-item.title' },
    'icon-size-font-size': { token: 'tabbar-item-icon-size', property: 'font-size', consumer: 'tabbar-item.icon' }
  }
})
