// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const backtopTheme = {
  bg: { token: 'backtop-bg', consumer: 'backtop.root', property: 'background-color', selector: '.wd-backtop--bg' },
  'border-color': { token: 'backtop-border-color', consumer: 'backtop.root', property: 'border-color', selector: '.wd-backtop' },
  color: { token: 'backtop-color', consumer: 'backtop.root', property: 'color', selector: '.wd-backtop' },
  height: { token: 'backtop-height', consumer: 'backtop.root', property: 'height', selector: '.wd-backtop' },
  'icon-size': { token: 'backtop-icon-size', consumer: 'backtop.icon', property: 'font-size', selector: '.wd-backtop__icon-size-probe' },
  radius: { token: 'backtop-radius', consumer: 'backtop.root', property: 'border-radius', selector: '.wd-backtop--square' },
  'radius-circle': { token: 'backtop-radius-circle', consumer: 'backtop.root', property: 'border-radius', selector: '.wd-backtop--circle' },
  'text-color': { token: 'backtop-text-color', consumer: 'backtop.text', property: 'color', selector: '.wd-backtop__text' },
  'text-font-size': { token: 'backtop-text-font-size', consumer: 'backtop.text', property: 'font-size', selector: '.wd-backtop__text' },
  'text-line-height': { token: 'backtop-text-line-height', consumer: 'backtop.text', property: 'line-height', selector: '.wd-backtop__text' },
  width: { token: 'backtop-width', consumer: 'backtop.root', property: 'width', selector: '.wd-backtop' }
} as const satisfies ThemeRoleMap
