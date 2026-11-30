import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    shadow: { token: 'popover-box-shadow', property: 'box-shadow', consumer: 'popover.container' },
    'inner-color': { token: 'popover-color', property: 'color', consumer: 'popover.inner' },
    'menu-text-color': { token: 'popover-color', property: 'color', consumer: 'popover.menu-text' },
    'inner-font-size': { token: 'popover-font-size', property: 'font-size', consumer: 'popover.inner' },
    'menu-text-font-size': { token: 'popover-font-size', property: 'font-size', consumer: 'popover.menu-text' },
    'inner-line-height': { token: 'popover-line-height', property: 'line-height', consumer: 'popover.inner' },
    'menu-text-line-height': {
      token: 'popover-line-height',
      property: 'line-height',
      consumer: 'popover.menu-text'
    },
    'inner-padding': { token: 'popover-padding', property: 'padding', consumer: 'popover.inner' },
    'menu-padding-left': { token: 'popover-padding', property: 'padding-left', consumer: 'popover.menu' },
    'menu-padding-right': { token: 'popover-padding', property: 'padding-right', consumer: 'popover.menu' },
    'menu-item-padding-top': {
      token: 'popover-padding',
      property: 'padding-top',
      consumer: 'popover.menu-item'
    },
    'menu-item-padding-bottom': {
      token: 'popover-padding',
      property: 'padding-bottom',
      consumer: 'popover.menu-item'
    },
    'menu-item-border-color': {
      token: 'popover-border-color',
      property: 'border-top-color',
      consumer: 'popover.menu-item'
    },
    'close-padding': {
      token: 'popover-close-icon-padding',
      property: 'padding',
      consumer: 'popover.close-padding'
    }
  }
})
