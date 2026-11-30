import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'tile-width': { token: 'upload-size', property: 'width', consumer: 'upload.tile' },
    'tile-height': { token: 'upload-size', property: 'height', consumer: 'upload.tile' },
    'tile-radius': { token: 'upload-radius', property: 'border-radius', consumer: 'upload.tile' },
    'tile-border-color': { token: 'upload-border-color', property: 'border-color', consumer: 'upload.tile' },
    'file-color': { token: 'upload-file-color', property: 'color', consumer: 'upload.file' },
    'file-icon-color': { token: 'upload-file-color', property: 'color', consumer: 'upload.file-icon' },
    'count-disabled-color': { token: 'upload-evoke-color-disabled', property: 'color', consumer: 'upload.count' },
    'evoke-disabled-color': { token: 'upload-evoke-color-disabled', property: 'color', consumer: 'upload.count' },
    'evoke-icon-disabled-color': {
      token: 'upload-evoke-icon-color-disabled',
      property: 'color',
      consumer: 'upload.evoke-icon'
    },
    'cover-icon-size': { token: 'upload-cover-icon-size', property: 'font-size', consumer: 'upload.cover-icon' },
    'video-icon-size': { token: 'upload-video-icon-size', property: 'font-size', consumer: 'upload.video-icon' },
    'preview-icon-size': { token: 'upload-preview-icon-size', property: 'font-size', consumer: 'upload.preview-icon' },
    'close-icon-size': { token: 'upload-close-icon-size', property: 'font-size', consumer: 'upload.close-icon' },
    'evoke-icon-size': { token: 'upload-evoke-icon-size', property: 'font-size', consumer: 'upload.evoke-icon' }
  }
})
