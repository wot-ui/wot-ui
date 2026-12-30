// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const progressTheme = decodeThemeRoles(
  'progress-',
  '.wd-progress--',
  ['progress.track', 'progress.fill', 'progress.root', 'progress.inner-label', 'progress.outer-label'],
  ['height', 'border-radius', 'font-size', 'line-height', 'color'],
  {
    'bar-height': [0, 0, '', '.wd-progress__outer'],
    'fill-radius': [1, 1, 'progress-radius', '.wd-progress__inner'],
    height: [2, 0, '', '.wd-progress'],
    'inner-label-font-size': [3, 2, 'progress-label-font-size', '.wd-progress__label--inner'],
    'inner-label-line-height': [3, 3, 'progress-label-line-height', '.wd-progress__label--inner'],
    'outer-label-color': [4, 4, 'progress-label-color', '.wd-progress__label'],
    'outer-label-font-size': [4, 2, 'progress-label-font-size', '.wd-progress__label'],
    'outer-label-line-height': [4, 3, 'progress-label-line-height', '.wd-progress__label'],
    'track-radius': [0, 1, 'progress-radius', '.wd-progress__outer']
  }
)
