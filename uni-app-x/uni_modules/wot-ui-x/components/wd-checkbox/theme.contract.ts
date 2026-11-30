import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'button-min-width': { token: 'checkbox-button-min-width', property: 'min-width', consumer: 'checkbox.button' },
    'button-max-width': { token: 'checkbox-button-max-width', property: 'max-width', consumer: 'checkbox.button' },
    'button-border-width': { token: 'checkbox-button-border-width', property: 'border-width', consumer: 'checkbox.button' },
    'button-border-color': { token: 'checkbox-button-bg', property: 'border-color', consumer: 'checkbox.button' },
    'button-border-checked': { token: 'checkbox-color-checked', property: 'border-color', consumer: 'checkbox.button' },
    'button-bg-checked': { token: 'checkbox-button-bg-checked', property: 'background-color', consumer: 'checkbox.button' },
    'button-color-checked': { token: 'checkbox-color-checked', property: 'color', consumer: 'checkbox.button' },
    'button-font-size': { token: 'checkbox-button-font-size', property: 'font-size', consumer: 'checkbox.button' },
    'button-line-height': { token: 'checkbox-button-line-height', property: 'line-height', consumer: 'checkbox.button' },
    'label-margin-left': { token: 'checkbox-label-margin', property: 'margin-left', consumer: 'checkbox.label-gap' },
    'label-margin-right': { token: 'checkbox-label-margin', property: 'margin-right', consumer: 'checkbox.label-gap' },
    'label-button-font-size': { token: 'checkbox-button-font-size', property: 'font-size', consumer: 'checkbox.label' },
    'label-button-line-height': { token: 'checkbox-button-line-height', property: 'line-height', consumer: 'checkbox.label' },
    'shape-width': { token: 'checkbox-button-shape-size', property: 'width', consumer: 'checkbox.shape' },
    'shape-height': { token: 'checkbox-button-shape-size', property: 'height', consumer: 'checkbox.shape' },
    'shape-bg': { token: 'checkbox-color-checked', property: 'background-color', consumer: 'checkbox.shape' },
    'icon-checked': { token: 'checkbox-color-checked', property: 'color', consumer: 'checkbox.icon' },
    'button-icon-font-size': { token: 'checkbox-button-icon-size', property: 'font-size', consumer: 'checkbox.icon' },
    'button-icon-width': { token: 'checkbox-button-icon-size', property: 'width', consumer: 'checkbox.icon' },
    'button-icon-height': { token: 'checkbox-button-icon-size', property: 'height', consumer: 'checkbox.icon' },
    'icon-font-size': { token: 'checkbox-icon-size', property: 'font-size', consumer: 'checkbox.icon' },
    'icon-width': { token: 'checkbox-icon-size', property: 'width', consumer: 'checkbox.icon' },
    'icon-height': { token: 'checkbox-icon-size', property: 'height', consumer: 'checkbox.icon' }
  }
})
