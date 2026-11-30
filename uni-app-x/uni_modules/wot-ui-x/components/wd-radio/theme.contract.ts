import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'button-min-width': {
      token: 'radio-button-min-width',
      property: 'min-width',
      consumer: 'radio.button'
    },
    'button-max-width': {
      token: 'radio-button-max-width',
      property: 'max-width',
      consumer: 'radio.button'
    },
    'button-border-width': {
      token: 'radio-button-border-width',
      property: 'border-width',
      consumer: 'radio.button'
    },
    'button-border-color': {
      token: 'radio-button-bg',
      property: 'border-color',
      consumer: 'radio.button'
    },
    'button-border-checked': {
      token: 'radio-checked-color',
      property: 'border-color',
      consumer: 'radio.button'
    },
    'button-bg-checked': {
      token: 'radio-button-checked-bg',
      property: 'background-color',
      consumer: 'radio.button'
    },
    'label-margin-left': {
      token: 'radio-label-margin',
      property: 'margin-left',
      consumer: 'radio.label-gap'
    },
    'label-margin-right': {
      token: 'radio-label-margin',
      property: 'margin-right',
      consumer: 'radio.label-gap'
    },
    'button-shape-width': {
      token: 'radio-button-shape-size',
      property: 'width',
      consumer: 'radio.shape'
    },
    'button-shape-height': {
      token: 'radio-button-shape-size',
      property: 'height',
      consumer: 'radio.shape'
    },
    'shape-bg': {
      token: 'radio-checked-color',
      property: 'background-color',
      consumer: 'radio.shape'
    },
    'icon-checked': {
      token: 'radio-checked-color',
      property: 'color',
      consumer: 'radio.icon'
    },
    'button-icon-font-size': {
      token: 'radio-button-icon-size',
      property: 'font-size',
      consumer: 'radio.icon'
    },
    'button-icon-width': {
      token: 'radio-button-icon-size',
      property: 'width',
      consumer: 'radio.icon'
    },
    'button-icon-height': {
      token: 'radio-button-icon-size',
      property: 'height',
      consumer: 'radio.icon'
    },
    'icon-font-size': {
      token: 'radio-icon-size',
      property: 'font-size',
      consumer: 'radio.icon'
    },
    'icon-width': {
      token: 'radio-icon-size',
      property: 'width',
      consumer: 'radio.icon'
    },
    'icon-height': {
      token: 'radio-icon-size',
      property: 'height',
      consumer: 'radio.icon'
    }
  }
})
