import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'nav-line-height': { token: 'tabs-nav-line-height', property: 'height', consumer: 'tabs.line' },
    'nav-sticky-width': { token: 'tabs-nav-sticky-width', property: 'width', consumer: 'tabs.header', concreteOnly: true },
    duration: { token: 'tabs-duration', property: 'transition-duration', consumer: 'tabs.map-arrow', concreteOnly: true },
    'map-modal-bg': { token: 'tabs-map-modal-bg', property: 'background-color', consumer: 'tabs.mask', concreteOnly: true },
    'map-btn-width': { token: 'tabs-map-btn-width', property: 'width', consumer: 'tabs.map-toggle', concreteOnly: true },
    'map-btn-height': { token: 'tabs-map-btn-height', property: 'height', consumer: 'tabs.map-toggle', concreteOnly: true },
    'map-btn-before-bg': { token: 'tabs-map-btn-before-bg', property: 'background-image', consumer: 'tabs.map-fade', concreteOnly: true },
    'map-color': { token: 'tabs-map-color', property: 'color', consumer: 'tabs.map-title', concreteOnly: true },
    'map-header-font-size': { token: 'tabs-map-header-font-size', property: 'font-size', consumer: 'tabs.map-title', concreteOnly: true },
    'map-header-line-height': { token: 'tabs-map-header-line-height', property: 'line-height', consumer: 'tabs.map-title', concreteOnly: true },
    'map-header-padding': { token: 'tabs-map-header-padding', property: 'padding', consumer: 'tabs.map-header', concreteOnly: true },
    'map-nav-btn-gap': { token: 'tabs-map-nav-btn-gap', property: 'margin-right', consumer: 'tabs.map-cell', concreteOnly: true },
    'map-row-gap': { token: 'tabs-map-nav-btn-gap', property: 'margin-top', consumer: 'tabs.map-row', concreteOnly: true },
    'map-nav-btn-disabled-opacity': {
      token: 'tabs-map-nav-btn-disabled-opacity',
      property: 'opacity',
      consumer: 'tabs.map-choice-disabled',
      concreteOnly: true
    },
    'map-nav-btn-bg': { token: 'tabs-map-nav-btn-bg', property: 'background-color', consumer: 'tabs.map-choice', concreteOnly: true },
    'map-nav-btn-color': { token: 'tabs-map-nav-btn-color', property: 'color', consumer: 'tabs.map-choice-label', concreteOnly: true },
    'map-nav-btn-radius': { token: 'tabs-map-nav-btn-radius', property: 'border-radius', consumer: 'tabs.map-choice', concreteOnly: true },
    'map-nav-btn-font-size': { token: 'tabs-map-nav-btn-font-size', property: 'font-size', consumer: 'tabs.map-choice-label', concreteOnly: true },
    'map-nav-btn-line-height': {
      token: 'tabs-map-nav-btn-line-height',
      property: 'line-height',
      consumer: 'tabs.map-choice-label',
      concreteOnly: true
    },
    'map-nav-btn-padding': { token: 'tabs-map-nav-btn-padding', property: 'padding', consumer: 'tabs.map-choice', concreteOnly: true },
    'map-body-padding': { token: 'tabs-map-body-padding', property: 'padding', consumer: 'tabs.map-body', concreteOnly: true },
    'map-body-bg': { token: 'tabs-map-body-bg', property: 'background-color', consumer: 'tabs.map-body', concreteOnly: true }
  }
})
