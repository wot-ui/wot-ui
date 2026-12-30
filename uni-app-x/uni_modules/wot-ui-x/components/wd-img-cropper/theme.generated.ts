// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const imgCropperTheme = decodeThemeRoles(
  'img-cropper-',
  '.wd-img-cropper--',
  ['img-cropper.cancel', 'img-cropper.corner', 'img-cropper.footer', 'img-cropper.grid', 'img-cropper.overlay', 'img-cropper.wrapper'],
  ['color', 'font-size', 'height', 'width', 'margin-top', 'background-color'],
  {
    'cancel-color': [0, 0, '', '.wd-img-cropper__cancel-text'],
    'cancel-font-size': [0, 1, '', '.wd-img-cropper__cancel-text'],
    'corner-height': [1, 2, 'img-cropper-corner-length', '.wd-img-cropper__corner'],
    'corner-width': [1, 3, 'img-cropper-corner-length', '.wd-img-cropper__corner'],
    'footer-btn-margin': [2, 4, '', '.wd-img-cropper__footer-btn'],
    'gridline-color': [3, 5, 'img-cropper-gridline-border-color', '.wd-img-cropper__grid-line'],
    'overlay-bg': [4, 5, '', '.wd-img-cropper__overlay'],
    'overlay-bg-highlight': [4, 5, '', '.wd-img-cropper__overlay--highlight'],
    'wrapper-bg': [5, 5, '', '.wd-img-cropper__wrapper']
  }
)
