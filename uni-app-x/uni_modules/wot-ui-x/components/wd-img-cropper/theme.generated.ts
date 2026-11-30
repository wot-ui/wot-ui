// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const imgCropperTheme = {
  'cancel-color': { token: 'img-cropper-cancel-color', consumer: 'img-cropper.cancel', property: 'color', selector: '.wd-img-cropper__cancel-text' },
  'cancel-font-size': {
    token: 'img-cropper-cancel-font-size',
    consumer: 'img-cropper.cancel',
    property: 'font-size',
    selector: '.wd-img-cropper__cancel-text'
  },
  'corner-height': { token: 'img-cropper-corner-length', consumer: 'img-cropper.corner', property: 'height', selector: '.wd-img-cropper__corner' },
  'corner-width': { token: 'img-cropper-corner-length', consumer: 'img-cropper.corner', property: 'width', selector: '.wd-img-cropper__corner' },
  'footer-btn-margin': {
    token: 'img-cropper-footer-btn-margin',
    consumer: 'img-cropper.footer',
    property: 'margin-top',
    selector: '.wd-img-cropper__footer-btn'
  },
  'gridline-color': {
    token: 'img-cropper-gridline-border-color',
    consumer: 'img-cropper.grid',
    property: 'background-color',
    selector: '.wd-img-cropper__grid-line'
  },
  'overlay-bg': {
    token: 'img-cropper-overlay-bg',
    consumer: 'img-cropper.overlay',
    property: 'background-color',
    selector: '.wd-img-cropper__overlay'
  },
  'overlay-bg-highlight': {
    token: 'img-cropper-overlay-bg-highlight',
    consumer: 'img-cropper.overlay',
    property: 'background-color',
    selector: '.wd-img-cropper__overlay--highlight'
  },
  'wrapper-bg': {
    token: 'img-cropper-wrapper-bg',
    consumer: 'img-cropper.wrapper',
    property: 'background-color',
    selector: '.wd-img-cropper__wrapper'
  }
} as const satisfies ThemeRoleMap
