import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'bar-bg': { token: 'slider-bar-bg', property: 'background-color', consumer: 'slider.bar' },
    'bar-height-capsule': { token: 'slider-bar-height-capsule', property: 'height', consumer: 'slider.bar' },
    'bar-height-capsule-vertical': { token: 'slider-bar-height-capsule', property: 'width', consumer: 'slider.bar' },
    'bar-radius': { token: 'slider-bar-radius', property: 'border-radius', consumer: 'slider.bar' },
    'line-radius': { token: 'slider-bar-radius', property: 'border-radius', consumer: 'slider.line' },
    'popover-text-bg': { token: 'slider-dot-popover-bg', property: 'background-color', consumer: 'slider.popover-text' },
    'popover-arrow-bg': { token: 'slider-dot-popover-bg', property: 'background-color', consumer: 'slider.popover-arrow' },
    'extreme-left': { token: 'slider-extreme-spacing', property: 'margin-left', consumer: 'slider.bar' },
    'extreme-right': { token: 'slider-extreme-spacing', property: 'margin-right', consumer: 'slider.bar' },
    'extreme-top': { token: 'slider-extreme-spacing', property: 'margin-top', consumer: 'slider.bar' },
    'extreme-bottom': { token: 'slider-extreme-spacing', property: 'margin-bottom', consumer: 'slider.bar' },
    'line-height-capsule-vertical': { token: 'slider-line-height-capsule', property: 'width', consumer: 'slider.line' },
    'line-height-capsule': { token: 'slider-line-height-capsule', property: 'height', consumer: 'slider.line' },
    'line-disabled-opacity': { token: 'slider-opacity-disabled', property: 'opacity', consumer: 'slider.line' },
    'root-disabled-opacity': { token: 'slider-opacity-disabled', property: 'opacity', consumer: 'slider.root' },
    'scale-disabled-opacity': { token: 'slider-opacity-disabled', property: 'opacity', consumer: 'slider.scale' },
    'scale-size-width': { token: 'slider-scale-size', property: 'width', consumer: 'slider.scale' },
    'scale-size-height': { token: 'slider-scale-size', property: 'height', consumer: 'slider.scale' },
    'scale-capsule-width': { token: 'slider-scale-capsule-width', property: 'width', consumer: 'slider.scale' },
    'scale-capsule-width-vertical': { token: 'slider-scale-capsule-width', property: 'height', consumer: 'slider.scale' },
    'marks-extra-padding': { token: 'slider-marks-extra-padding', property: 'padding-bottom', consumer: 'slider.root' },
    'marks-padding-vertical': { token: 'slider-marks-extra-padding', property: 'padding-left', consumer: 'slider.root' },
    'marks-extra-capsule-padding': {
      token: 'slider-marks-extra-capsule-padding',
      property: 'padding-bottom',
      consumer: 'slider.root'
    },
    'marks-capsule-padding-vertical': {
      token: 'slider-marks-extra-capsule-padding',
      property: 'padding-left',
      consumer: 'slider.root'
    },
    'marks-desc-spacing': { token: 'slider-marks-desc-spacing', property: 'top', consumer: 'slider.scale-desc' },
    'marks-desc-spacing-vertical': { token: 'slider-marks-desc-spacing', property: 'right', consumer: 'slider.scale-desc' },
    'marks-desc-capsule-spacing': { token: 'slider-marks-desc-capsule-spacing', property: 'top', consumer: 'slider.scale-desc' },
    'marks-desc-capsule-spacing-vertical': {
      token: 'slider-marks-desc-capsule-spacing',
      property: 'right',
      consumer: 'slider.scale-desc'
    }
  }
})
