// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const imagePreviewTheme = decodeThemeRoles(
  'image-preview-',
  '.wd-image-preview--',
  ['image-preview.close-left', 'image-preview.close-right', 'image-preview.index-text', 'image-preview.indicator'],
  ['left', 'top', 'right', 'color', 'font-size', 'font-weight', 'line-height'],
  {
    'close-left-left': [0, 0, 'image-preview-close-margin', '.wd-image-preview__close--top-left'],
    'close-left-top': [0, 1, 'image-preview-close-margin', '.wd-image-preview__close--top-left'],
    'close-right-right': [1, 2, 'image-preview-close-margin', '.wd-image-preview__close--top-right'],
    'close-right-top': [1, 1, 'image-preview-close-margin', '.wd-image-preview__close--top-right'],
    'index-color': [2, 3, '', '.wd-image-preview__index-text'],
    'index-font-size': [2, 4, '', '.wd-image-preview__index-text'],
    'index-font-weight': [2, 5, '', '.wd-image-preview__index-text'],
    'index-line-height': [2, 6, '', '.wd-image-preview__index-text'],
    'index-margin': [3, 1, '', '.wd-image-preview__indicator']
  }
)
