import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'close-left-top': { token: 'video-preview-close-margin', property: 'top', consumer: 'video-preview.close-left' },
    'close-left-left': { token: 'video-preview-close-margin', property: 'left', consumer: 'video-preview.close-left' },
    'close-right-top': { token: 'video-preview-close-margin', property: 'top', consumer: 'video-preview.close-right' },
    'close-right-right': { token: 'video-preview-close-margin', property: 'right', consumer: 'video-preview.close-right' }
  }
})
