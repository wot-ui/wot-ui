// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const imagePreviewTheme = {
  'close-left-left': {
    token: 'image-preview-close-margin',
    consumer: 'image-preview.close-left',
    property: 'left',
    selector: '.wd-image-preview__close--top-left'
  },
  'close-left-top': {
    token: 'image-preview-close-margin',
    consumer: 'image-preview.close-left',
    property: 'top',
    selector: '.wd-image-preview__close--top-left'
  },
  'close-right-right': {
    token: 'image-preview-close-margin',
    consumer: 'image-preview.close-right',
    property: 'right',
    selector: '.wd-image-preview__close--top-right'
  },
  'close-right-top': {
    token: 'image-preview-close-margin',
    consumer: 'image-preview.close-right',
    property: 'top',
    selector: '.wd-image-preview__close--top-right'
  },
  'index-color': {
    token: 'image-preview-index-color',
    consumer: 'image-preview.index-text',
    property: 'color',
    selector: '.wd-image-preview__index-text'
  },
  'index-font-size': {
    token: 'image-preview-index-font-size',
    consumer: 'image-preview.index-text',
    property: 'font-size',
    selector: '.wd-image-preview__index-text'
  },
  'index-font-weight': {
    token: 'image-preview-index-font-weight',
    consumer: 'image-preview.index-text',
    property: 'font-weight',
    selector: '.wd-image-preview__index-text'
  },
  'index-line-height': {
    token: 'image-preview-index-line-height',
    consumer: 'image-preview.index-text',
    property: 'line-height',
    selector: '.wd-image-preview__index-text'
  },
  'index-margin': {
    token: 'image-preview-index-margin',
    consumer: 'image-preview.indicator',
    property: 'top',
    selector: '.wd-image-preview__indicator'
  }
} as const satisfies ThemeRoleMap
