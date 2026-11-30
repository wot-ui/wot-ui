import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    bg: { token: 'cell-bg', property: 'background-color', consumer: 'cell.root' },
    'border-left': { token: 'cell-border-margin-horizontal', property: 'left', consumer: 'cell.border' },
    'border-right': { token: 'cell-border-margin-horizontal', property: 'right', consumer: 'cell.border' },
    'border-color': { token: 'cell-border-color', property: 'background-color', consumer: 'cell.border' },
    'required-left': { token: 'cell-required-margin', property: 'margin-right', consumer: 'cell.required' },
    'required-right': { token: 'cell-required-margin', property: 'margin-left', consumer: 'cell.required' },
    'suffix-margin-left': { token: 'cell-arrow-margin-left', property: 'margin-left', consumer: 'cell.arrow' },
    'icon-size': { token: 'cell-icon-size', property: 'font-size', consumer: 'cell.icon' },
    'arrow-size': { token: 'cell-arrow-size', property: 'font-size', consumer: 'cell.arrow' },
    'vertical-padding-top': { token: 'cell-vertical-padding-top', property: 'margin-top', consumer: 'cell.root' }
  }
})
