import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'option-disabled-opacity': {
      token: 'drop-menu-option-opacity-disabled',
      property: 'opacity',
      consumer: 'drop-menu.option-disabled',
      concreteOnly: true
    },
    'arrow-spacing': {
      token: 'drop-menu-arrow-spacing',
      property: 'margin-left',
      consumer: 'drop-menu.option-title-icon-spacing',
      concreteOnly: true
    },
    'active-text-color': {
      token: 'drop-menu-text-color-active',
      property: 'color',
      consumer: 'drop-menu.option-title-text-active',
      concreteOnly: true
    },
    'active-text-font-weight': {
      token: 'drop-menu-text-font-weight-active',
      property: 'font-weight',
      consumer: 'drop-menu.option-title-text-weight',
      concreteOnly: true
    }
  }
})
