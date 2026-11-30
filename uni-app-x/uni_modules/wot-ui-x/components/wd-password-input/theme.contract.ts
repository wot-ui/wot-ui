import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'item-background': {
      token: 'password-input-bg',
      property: 'background-color',
      consumer: 'password-input.root',
      concreteOnly: true
    },
    'padding-left': { token: 'password-input-margin', property: 'padding-left', consumer: 'password-input.root' },
    'padding-right': { token: 'password-input-margin', property: 'padding-right', consumer: 'password-input.root' },
    'info-margin-top': { token: 'password-input-margin', property: 'margin-top', consumer: 'password-input.info' },
    'border-width': { token: 'password-input-border-width', property: 'border-width', consumer: 'password-input.item' },
    'border-right-width': {
      token: 'password-input-border-width',
      property: 'border-right-width',
      consumer: 'password-input.item'
    },
    'radius-top-left': {
      token: 'password-input-radius',
      property: 'border-top-left-radius',
      consumer: 'password-input.item'
    },
    'radius-top-right': {
      token: 'password-input-radius',
      property: 'border-top-right-radius',
      consumer: 'password-input.item'
    },
    'radius-bottom-left': {
      token: 'password-input-radius',
      property: 'border-bottom-left-radius',
      consumer: 'password-input.item'
    },
    'radius-bottom-right': {
      token: 'password-input-radius',
      property: 'border-bottom-right-radius',
      consumer: 'password-input.item'
    },
    'dot-width': { token: 'password-input-dot-size', property: 'width', consumer: 'password-input.dot' },
    'dot-height': { token: 'password-input-dot-size', property: 'height', consumer: 'password-input.dot' },
    'dot-color': { token: 'password-input-dot-color', property: 'background-color', consumer: 'password-input.dot' },
    'cursor-color': {
      token: 'password-input-cursor-color',
      property: 'background-color',
      consumer: 'password-input.cursor'
    },
    'info-text-color': {
      token: 'password-input-info-color',
      property: 'color',
      consumer: 'password-input.info'
    },
    'error-info-text-color': {
      token: 'password-input-error-info-color',
      property: 'color',
      consumer: 'password-input.info'
    },
    'info-text-font-size': {
      token: 'password-input-info-font-size',
      property: 'font-size',
      consumer: 'password-input.info'
    }
  }
})
