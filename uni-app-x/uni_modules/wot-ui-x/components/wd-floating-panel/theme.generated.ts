// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const floatingPanelTheme = decodeThemeRoles(
  'floating-panel-',
  '.wd-floating-panel--',
  ['floating-panel.bar', 'floating-panel.background', 'floating-panel.root', 'floating-panel.content', 'floating-panel.header'],
  ['background-color', 'height', 'border-radius', 'width', 'border-top-left-radius', 'border-top-right-radius', 'z-index'],
  {
    'bar-bg': [0, 0, '', '.wd-floating-panel__header-bar--bg'],
    'bar-height': [0, 1, '', '.wd-floating-panel__header-bar--height'],
    'bar-radius': [0, 2, '', '.wd-floating-panel__header-bar--radius'],
    'bar-width': [0, 3, '', '.wd-floating-panel__header-bar--width'],
    'bg-background': [1, 0, 'floating-panel-bg', '.wd-floating-panel__background--bg'],
    'bg-root': [2, 0, 'floating-panel-bg', '.wd-floating-panel--bg'],
    'content-bg': [3, 0, '', '.wd-floating-panel__content--bg'],
    'header-height': [4, 1, '', '.wd-floating-panel__header--height'],
    'radius-top-left': [2, 4, 'floating-panel-radius', '.wd-floating-panel--border-top-left-radius'],
    'radius-top-right': [2, 5, 'floating-panel-radius', '.wd-floating-panel--border-top-right-radius'],
    'z-index': [2, 6]
  }
)
