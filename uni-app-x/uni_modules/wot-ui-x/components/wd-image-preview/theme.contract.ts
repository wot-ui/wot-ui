import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'index-margin': { token: 'image-preview-index-margin', property: 'top', consumer: 'image-preview.indicator' },
    'close-left-top': { token: 'image-preview-close-margin', property: 'top', consumer: 'image-preview.close-left' },
    'close-left-left': { token: 'image-preview-close-margin', property: 'left', consumer: 'image-preview.close-left' },
    'close-right-top': { token: 'image-preview-close-margin', property: 'top', consumer: 'image-preview.close-right' },
    'close-right-right': {
      token: 'image-preview-close-margin',
      property: 'right',
      consumer: 'image-preview.close-right'
    }
  }
})
