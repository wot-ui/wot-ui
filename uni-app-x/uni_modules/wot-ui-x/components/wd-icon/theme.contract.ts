import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'size-width': { token: 'icon-font-size', property: 'width', consumer: 'icon.root' },
    'size-height': { token: 'icon-font-size', property: 'height', consumer: 'icon.root' },
    'image-width': { token: 'icon-font-size', property: 'width', consumer: 'icon.root' },
    'image-height': { token: 'icon-font-size', property: 'height', consumer: 'icon.root' },
    'glyph-font-size': { token: 'icon-font-size', property: 'font-size', consumer: 'icon.root' },
    'glyph-line-height': { token: 'icon-font-size', property: 'line-height', consumer: 'icon.root' }
  }
})
