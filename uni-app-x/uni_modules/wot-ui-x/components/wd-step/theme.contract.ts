import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'circle-bg': { token: 'step-circle-bg', property: 'background-color', consumer: 'step.circle' },
    'header-vertical-dot-top': {
      token: 'step-vertical-header-dot-top',
      property: 'top',
      consumer: 'step.header'
    },
    'dot-radius': {
      token: 'step-circle-border-radius',
      property: 'border-radius',
      consumer: 'step.dot'
    },
    'circle-radius': {
      token: 'step-circle-border-radius',
      property: 'border-radius',
      consumer: 'step.circle'
    },
    'circle-process-border-color': {
      token: 'step-process-bg',
      property: 'border-color',
      consumer: 'step.circle'
    },
    'circle-text-wait-color': {
      token: 'step-circle-text-color',
      property: 'color',
      consumer: 'step.circle-text'
    },
    'circle-text-finished-color': {
      token: 'step-circle-text-finished-color',
      property: 'color',
      consumer: 'step.circle-text'
    },
    'circle-text-error-color': {
      token: 'step-error-color',
      property: 'color',
      consumer: 'step.circle-text'
    },
    'icon-size': {
      token: 'step-icon-size',
      property: 'font-size',
      consumer: 'step.icon'
    },
    'circle-icon-size': {
      token: 'step-circle-icon-size',
      property: 'font-size',
      consumer: 'step.circle-icon'
    },
    'title-wait-color': {
      token: 'step-title-color',
      property: 'color',
      consumer: 'step.title'
    },
    'title-finished-color': {
      token: 'step-title-color',
      property: 'color',
      consumer: 'step.title'
    },
    'title-process-color': {
      token: 'step-title-color-active',
      property: 'color',
      consumer: 'step.title'
    },
    'line-color': {
      token: 'step-line-color',
      property: 'background-color',
      consumer: 'step.line'
    },
    'line-active-color': {
      token: 'step-line-active-color',
      property: 'background-color',
      consumer: 'step.line'
    }
  }
})
