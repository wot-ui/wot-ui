import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    'gridline-color': {
      token: 'img-cropper-gridline-border-color',
      property: 'background-color',
      consumer: 'img-cropper.grid'
    },
    'corner-width': { token: 'img-cropper-corner-length', property: 'width', consumer: 'img-cropper.corner' },
    'corner-height': { token: 'img-cropper-corner-length', property: 'height', consumer: 'img-cropper.corner' },
    'footer-btn-margin': {
      token: 'img-cropper-footer-btn-margin',
      property: 'margin-top',
      consumer: 'img-cropper.footer'
    }
  }
})
