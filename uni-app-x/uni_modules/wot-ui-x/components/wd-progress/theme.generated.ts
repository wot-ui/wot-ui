// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const progressTheme = {
  'bar-height': { token: 'progress-bar-height', consumer: 'progress.track', property: 'height', selector: '.wd-progress__outer' },
  'fill-radius': { token: 'progress-radius', consumer: 'progress.fill', property: 'border-radius', selector: '.wd-progress__inner' },
  height: { token: 'progress-height', consumer: 'progress.root', property: 'height', selector: '.wd-progress' },
  'inner-label-font-size': {
    token: 'progress-label-font-size',
    consumer: 'progress.inner-label',
    property: 'font-size',
    selector: '.wd-progress__label--inner'
  },
  'inner-label-line-height': {
    token: 'progress-label-line-height',
    consumer: 'progress.inner-label',
    property: 'line-height',
    selector: '.wd-progress__label--inner'
  },
  'outer-label-color': { token: 'progress-label-color', consumer: 'progress.outer-label', property: 'color', selector: '.wd-progress__label' },
  'outer-label-font-size': {
    token: 'progress-label-font-size',
    consumer: 'progress.outer-label',
    property: 'font-size',
    selector: '.wd-progress__label'
  },
  'outer-label-line-height': {
    token: 'progress-label-line-height',
    consumer: 'progress.outer-label',
    property: 'line-height',
    selector: '.wd-progress__label'
  },
  'track-radius': { token: 'progress-radius', consumer: 'progress.track', property: 'border-radius', selector: '.wd-progress__outer' }
} as const satisfies ThemeRoleMap
