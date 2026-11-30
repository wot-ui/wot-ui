// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const uploadTheme = {
  'close-bg': { token: 'upload-close-bg', consumer: 'upload.close', property: 'background-color', selector: '.wd-upload__close--bg' },
  'close-icon-color': {
    token: 'upload-close-icon-color',
    consumer: 'upload.close-icon',
    property: 'color',
    selector: '.wd-upload__close-icon--color'
  },
  'close-icon-size': {
    token: 'upload-close-icon-size',
    consumer: 'upload.close-icon',
    property: 'font-size',
    selector: '.wd-upload__close-icon--font-size'
  },
  'close-padding': { token: 'upload-close-padding', consumer: 'upload.close', property: 'padding', selector: '.wd-upload__close--padding' },
  'close-radius': { token: 'upload-close-radius', consumer: 'upload.close', property: 'border-radius', selector: '.wd-upload__close--radius' },
  'count-disabled-color': {
    token: 'upload-evoke-color-disabled',
    consumer: 'upload.count',
    property: 'color',
    selector: '.wd-upload__count--disabled'
  },
  'cover-icon-size': {
    token: 'upload-cover-icon-size',
    consumer: 'upload.cover-icon',
    property: 'font-size',
    selector: '.wd-upload__cover-icon--font-size'
  },
  'evoke-bg': { token: 'upload-evoke-bg', consumer: 'upload.media', property: 'background-color', selector: '.wd-upload__media--bg' },
  'evoke-color': { token: 'upload-evoke-color', consumer: 'upload.count', property: 'color', selector: '.wd-upload__count--normal' },
  'evoke-disabled-color': {
    token: 'upload-evoke-color-disabled',
    consumer: 'upload.count',
    property: 'color',
    selector: '.wd-upload__evoke--disabled'
  },
  'evoke-font-size': { token: 'upload-evoke-font-size', consumer: 'upload.count', property: 'font-size', selector: '.wd-upload__count--font-size' },
  'evoke-icon-color': {
    token: 'upload-evoke-icon-color',
    consumer: 'upload.evoke-icon',
    property: 'color',
    selector: '.wd-upload__evoke-icon--normal'
  },
  'evoke-icon-disabled-color': {
    token: 'upload-evoke-icon-color-disabled',
    consumer: 'upload.evoke-icon',
    property: 'color',
    selector: '.wd-upload__evoke-icon--disabled'
  },
  'evoke-icon-size': {
    token: 'upload-evoke-icon-size',
    consumer: 'upload.evoke-icon',
    property: 'font-size',
    selector: '.wd-upload__evoke-icon--font-size'
  },
  'evoke-line-height': {
    token: 'upload-evoke-line-height',
    consumer: 'upload.count',
    property: 'line-height',
    selector: '.wd-upload__count--line-height'
  },
  'file-color': { token: 'upload-file-color', consumer: 'upload.file', property: 'color', selector: '.wd-upload__file-name--color' },
  'file-font-size': { token: 'upload-file-font-size', consumer: 'upload.file', property: 'font-size', selector: '.wd-upload__file-name--font-size' },
  'file-icon-color': { token: 'upload-file-color', consumer: 'upload.file-icon', property: 'color', selector: '.wd-upload__file-icon--color' },
  'file-line-height': {
    token: 'upload-file-line-height',
    consumer: 'upload.file',
    property: 'line-height',
    selector: '.wd-upload__file-name--line-height'
  },
  'file-padding': { token: 'upload-file-padding', consumer: 'upload.file', property: 'padding', selector: '.wd-upload__file-name--padding' },
  'mask-bg': { token: 'upload-mask-bg', consumer: 'upload.mask', property: 'background-color', selector: '.wd-upload__mask--bg' },
  'preview-icon-color': {
    token: 'upload-preview-icon-color',
    consumer: 'upload.preview-icon',
    property: 'color',
    selector: '.wd-upload__preview-icon--color'
  },
  'preview-icon-size': {
    token: 'upload-preview-icon-size',
    consumer: 'upload.preview-icon',
    property: 'font-size',
    selector: '.wd-upload__preview-icon--font-size'
  },
  'preview-margin': { token: 'upload-preview-margin', consumer: 'upload.preview', property: 'margin', selector: '.wd-upload__preview--margin' },
  'progress-color': { token: 'upload-progress-color', consumer: 'upload.progress', property: 'color', selector: '.wd-upload__progress--color' },
  'progress-font-size': {
    token: 'upload-progress-font-size',
    consumer: 'upload.progress',
    property: 'font-size',
    selector: '.wd-upload__progress--font-size'
  },
  'progress-line-height': {
    token: 'upload-progress-line-height',
    consumer: 'upload.progress',
    property: 'line-height',
    selector: '.wd-upload__progress--line-height'
  },
  'row-spacing': { token: 'upload-row-spacing', consumer: 'upload.evoke', property: 'margin-bottom', selector: '.wd-upload__evoke--row-spacing' },
  'tile-border-color': {
    token: 'upload-border-color',
    consumer: 'upload.tile',
    property: 'border-color',
    selector: '.wd-upload__tile--border-color'
  },
  'tile-height': { token: 'upload-size', consumer: 'upload.tile', property: 'height', selector: '.wd-upload__tile--height' },
  'tile-radius': { token: 'upload-radius', consumer: 'upload.tile', property: 'border-radius', selector: '.wd-upload__tile--radius' },
  'tile-width': { token: 'upload-size', consumer: 'upload.tile', property: 'width', selector: '.wd-upload__tile--width' },
  'video-icon-color': {
    token: 'upload-video-icon-color',
    consumer: 'upload.video-icon',
    property: 'color',
    selector: '.wd-upload__video-icon--color'
  },
  'video-icon-size': {
    token: 'upload-video-icon-size',
    consumer: 'upload.video-icon',
    property: 'font-size',
    selector: '.wd-upload__video-icon--font-size'
  }
} as const satisfies ThemeRoleMap
