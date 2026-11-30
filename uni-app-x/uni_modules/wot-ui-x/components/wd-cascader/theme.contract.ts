import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'loading-opacity': {
      token: 'cascader-loading-opacity',
      property: 'opacity',
      consumer: 'cascader.list',
      concreteOnly: true
    },
    'loading-height': {
      token: 'cascader-list-height',
      property: 'height',
      consumer: 'cascader.loading',
      concreteOnly: true
    },
    'confirm-disabled-opacity': {
      token: 'cascader-confirm-opacity-disabled',
      property: 'opacity',
      consumer: 'cascader.confirm-text-disabled',
      concreteOnly: true
    },
    bg: { token: 'cascader-bg', property: 'background-color', consumer: 'cascader.panel' },
    'list-height-panel': {
      token: 'cascader-list-height',
      property: 'height',
      consumer: 'cascader.panel'
    },
    'list-height-list': {
      token: 'cascader-list-height',
      property: 'height',
      consumer: 'cascader.list'
    },
    'list-item-color-checked': {
      token: 'cascader-list-item-color-checked',
      property: 'color',
      consumer: 'cascader.list-item-label-selected'
    }
  }
})
