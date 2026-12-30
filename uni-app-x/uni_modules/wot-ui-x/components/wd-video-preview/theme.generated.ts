// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const videoPreviewTheme = decodeThemeRoles(
  'video-preview-',
  '.wd-video-preview--',
  ['video-preview.close-left', 'video-preview.close-right', 'video-preview.close', 'video-preview.video'],
  ['left', 'top', 'right', 'z-index', 'height'],
  {
    'close-left-left': [0, 0, 'video-preview-close-margin', '.wd-video-preview__close--left-top'],
    'close-left-top': [0, 1, 'video-preview-close-margin', '.wd-video-preview__close--left-top'],
    'close-right-right': [1, 2, 'video-preview-close-margin', '.wd-video-preview__close--right-top'],
    'close-right-top': [1, 1, 'video-preview-close-margin', '.wd-video-preview__close--right-top'],
    'close-z-index': [2, 3, '', '.wd-video-preview__close'],
    'video-height': [3, 4, '', '.wd-video-preview__video']
  }
)
