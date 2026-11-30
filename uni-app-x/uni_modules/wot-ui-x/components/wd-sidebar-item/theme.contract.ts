import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    bg: { token: 'sidebar-item-bg', property: 'background-color', consumer: 'sidebar-item.root' },
    color: { token: 'sidebar-item-color', property: 'color', consumer: 'sidebar-item.root' },
    'label-color': { token: 'sidebar-item-color', property: 'color', consumer: 'sidebar-item.label' },
    'color-active': { token: 'sidebar-item-color-active', property: 'color', consumer: 'sidebar-item.root' },
    'label-color-active': {
      token: 'sidebar-item-color-active',
      property: 'color',
      consumer: 'sidebar-item.label'
    },
    'color-disabled': {
      token: 'sidebar-item-color-disabled',
      property: 'color',
      consumer: 'sidebar-item.root'
    },
    'label-color-disabled': {
      token: 'sidebar-item-color-disabled',
      property: 'color',
      consumer: 'sidebar-item.label'
    },
    'font-size': { token: 'sidebar-item-font-size', property: 'font-size', consumer: 'sidebar-item.root' },
    'label-font-size': { token: 'sidebar-item-font-size', property: 'font-size', consumer: 'sidebar-item.label' },
    'line-height': {
      token: 'sidebar-item-line-height',
      property: 'line-height',
      consumer: 'sidebar-item.root'
    },
    'label-line-height': {
      token: 'sidebar-item-line-height',
      property: 'line-height',
      consumer: 'sidebar-item.label'
    },
    'min-height': { token: 'sidebar-item-min-height', property: 'min-height', consumer: 'sidebar-item.root' },
    'prefix-radius': {
      token: 'sidebar-item-border-radius',
      property: 'border-bottom-right-radius',
      consumer: 'sidebar-item.root'
    },
    'suffix-radius': {
      token: 'sidebar-item-border-radius',
      property: 'border-top-right-radius',
      consumer: 'sidebar-item.root'
    },
    'indicator-radius': {
      token: 'sidebar-item-indicator-width',
      property: 'border-radius',
      consumer: 'sidebar-item.indicator'
    },
    'indicator-color': {
      token: 'sidebar-item-color-active',
      property: 'background-color',
      consumer: 'sidebar-item.indicator'
    },
    'icon-size': { token: 'sidebar-item-icon-size', property: 'font-size', consumer: 'sidebar-item.icon' },
    'indicator-width': {
      token: 'sidebar-item-indicator-width',
      property: 'width',
      consumer: 'sidebar-item.indicator'
    },
    padding: { token: 'sidebar-item-padding', property: 'padding', consumer: 'sidebar-item.content' }
  }
})
