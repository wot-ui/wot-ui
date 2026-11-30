// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const videoPreviewTheme = {
  'close-left-left': {
    token: 'video-preview-close-margin',
    consumer: 'video-preview.close-left',
    property: 'left',
    selector: '.wd-video-preview__close--left-top'
  },
  'close-left-top': {
    token: 'video-preview-close-margin',
    consumer: 'video-preview.close-left',
    property: 'top',
    selector: '.wd-video-preview__close--left-top'
  },
  'close-right-right': {
    token: 'video-preview-close-margin',
    consumer: 'video-preview.close-right',
    property: 'right',
    selector: '.wd-video-preview__close--right-top'
  },
  'close-right-top': {
    token: 'video-preview-close-margin',
    consumer: 'video-preview.close-right',
    property: 'top',
    selector: '.wd-video-preview__close--right-top'
  },
  'close-z-index': {
    token: 'video-preview-close-z-index',
    consumer: 'video-preview.close',
    property: 'z-index',
    selector: '.wd-video-preview__close'
  },
  'video-height': { token: 'video-preview-video-height', consumer: 'video-preview.video', property: 'height', selector: '.wd-video-preview__video' }
} as const satisfies ThemeRoleMap
