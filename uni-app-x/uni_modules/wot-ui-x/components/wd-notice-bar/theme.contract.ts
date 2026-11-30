import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'info-bg': {
      token: 'notice-bar-info-bg',
      property: 'background-color',
      consumer: 'notice-bar.root',
      concreteOnly: true
    },
    'info-color': { token: 'notice-bar-info-color', property: 'color', consumer: 'notice-bar.root' },
    'warning-color': { token: 'notice-bar-warning-color', property: 'color', consumer: 'notice-bar.root' },
    'danger-color': { token: 'notice-bar-danger-color', property: 'color', consumer: 'notice-bar.root' },
    'font-size': { token: 'notice-bar-font-size', property: 'font-size', consumer: 'notice-bar.root' },
    'text-font-size': { token: 'notice-bar-font-size', property: 'font-size', consumer: 'notice-bar.text' },
    'line-height': { token: 'notice-bar-line-height', property: 'line-height', consumer: 'notice-bar.root' },
    'text-line-height': {
      token: 'notice-bar-line-height',
      property: 'line-height',
      consumer: 'notice-bar.text'
    },
    'text-info-color': { token: 'notice-bar-info-color', property: 'color', consumer: 'notice-bar.text' },
    'text-warning-color': { token: 'notice-bar-warning-color', property: 'color', consumer: 'notice-bar.text' },
    'text-danger-color': { token: 'notice-bar-danger-color', property: 'color', consumer: 'notice-bar.text' },
    'prefix-size': { token: 'notice-bar-prefix-size', property: 'font-size', consumer: 'notice-bar.prefix' },
    'suffix-size': { token: 'notice-bar-suffix-size', property: 'font-size', consumer: 'notice-bar.suffix' },
    'row-height': { token: 'notice-bar-line-height', property: 'height', consumer: 'notice-bar.row' },
    'wrap-height': { token: 'notice-bar-line-height', property: 'height', consumer: 'notice-bar.wrap' }
  }
})
