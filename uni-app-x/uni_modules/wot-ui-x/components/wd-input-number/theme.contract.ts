import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'line-h-color': { token: 'input-number-action-color', property: 'background-color', consumer: 'input-number.action-line' },
    'line-v-color': { token: 'input-number-action-color', property: 'background-color', consumer: 'input-number.action-line' },
    'line-h-disabled': {
      token: 'input-number-action-disabled-color',
      property: 'background-color',
      consumer: 'input-number.action-line'
    },
    'line-v-disabled': {
      token: 'input-number-action-disabled-color',
      property: 'background-color',
      consumer: 'input-number.action-line'
    },
    'line-h-primary': {
      token: 'input-number-action-primary-color',
      property: 'background-color',
      consumer: 'input-number.action-line'
    },
    'line-v-primary': {
      token: 'input-number-action-primary-color',
      property: 'background-color',
      consumer: 'input-number.action-line'
    },
    'line-h-primary-sub': {
      token: 'input-number-action-primary-sub-color',
      property: 'background-color',
      consumer: 'input-number.action-line'
    },
    'primary-sub-border': {
      token: 'input-number-action-primary-sub-color',
      property: 'border-color',
      consumer: 'input-number.action'
    },
    'action-border': { token: 'input-number-border-color', property: 'border-color', consumer: 'input-number.action' },
    'action-opacity': { token: 'input-number-disabled-opacity', property: 'opacity', consumer: 'input-number.action' },
    'radius-sub-top-left': {
      token: 'input-number-action-border-radius',
      property: 'border-top-left-radius',
      consumer: 'input-number.action'
    },
    'radius-sub-bottom-left': {
      token: 'input-number-action-border-radius',
      property: 'border-bottom-left-radius',
      consumer: 'input-number.action'
    },
    'radius-add-top-right': {
      token: 'input-number-action-border-radius',
      property: 'border-top-right-radius',
      consumer: 'input-number.action'
    },
    'radius-add-bottom-right': {
      token: 'input-number-action-border-radius',
      property: 'border-bottom-right-radius',
      consumer: 'input-number.action'
    },
    'radius-full-sub-top-left': {
      token: 'input-number-action-border-radius-full',
      property: 'border-top-left-radius',
      consumer: 'input-number.action'
    },
    'radius-full-sub-bottom-left': {
      token: 'input-number-action-border-radius-full',
      property: 'border-bottom-left-radius',
      consumer: 'input-number.action'
    },
    'radius-full-add-top-right': {
      token: 'input-number-action-border-radius-full',
      property: 'border-top-right-radius',
      consumer: 'input-number.action'
    },
    'radius-full-add-bottom-right': {
      token: 'input-number-action-border-radius-full',
      property: 'border-bottom-right-radius',
      consumer: 'input-number.action'
    },
    'divider-width': { token: 'input-number-action-divider-width', property: 'width', consumer: 'input-number.divider' },
    'divider-bg': {
      token: 'input-number-action-divider-bg',
      property: 'background-color',
      consumer: 'input-number.divider'
    },
    'divider-split-bg': {
      token: 'input-number-action-divider-split-bg',
      property: 'background-color',
      consumer: 'input-number.divider'
    },
    'inner-height': { token: 'input-number-input-height', property: 'height', consumer: 'input-number.inner' },
    'inner-padding': { token: 'input-number-input-padding', property: 'padding', consumer: 'input-number.inner' },
    'inner-bg': { token: 'input-number-input-bg', property: 'background-color', consumer: 'input-number.inner' },
    'inner-border': { token: 'input-number-border-color', property: 'border-color', consumer: 'input-number.inner' },
    'input-font-size': { token: 'input-number-font-size', property: 'font-size', consumer: 'input-number.input' }
  }
})
