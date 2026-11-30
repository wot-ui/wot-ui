// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const dropMenuTheme = {
  'active-text-color': {
    token: 'drop-menu-text-color-active',
    consumer: 'drop-menu.option-title-text-active',
    property: 'color',
    selector: '.wd-drop-menu__option-title-text--color-active'
  },
  'active-text-font-weight': {
    token: 'drop-menu-text-font-weight-active',
    consumer: 'drop-menu.option-title-text-weight',
    property: 'font-weight',
    selector: '.wd-drop-menu__option-title-text--font-weight-active'
  },
  'arrow-spacing': {
    token: 'drop-menu-arrow-spacing',
    consumer: 'drop-menu.option-title-icon-spacing',
    property: 'margin-left',
    selector: '.wd-drop-menu__option-title-icon--spacing'
  },
  height: { token: 'drop-menu-height', consumer: 'drop-menu.option', property: 'height', selector: '.wd-drop-menu__option--height' },
  'list-bg': { token: 'drop-menu-list-bg', consumer: 'drop-menu.list', property: 'background-color', selector: '.wd-drop-menu__list--bg' },
  'option-disabled-opacity': {
    token: 'drop-menu-option-opacity-disabled',
    consumer: 'drop-menu.option-disabled',
    property: 'opacity',
    selector: '.wd-drop-menu__option--opacity-disabled'
  },
  'option-padding': {
    token: 'drop-menu-option-padding',
    consumer: 'drop-menu.option-padding',
    property: 'padding',
    selector: '.wd-drop-menu__option--padding'
  },
  'text-color': {
    token: 'drop-menu-text-color',
    consumer: 'drop-menu.option-title-text',
    property: 'color',
    selector: '.wd-drop-menu__option-title-text--color'
  },
  'text-font-size': {
    token: 'drop-menu-text-font-size',
    consumer: 'drop-menu.option-title-text-font-size',
    property: 'font-size',
    selector: '.wd-drop-menu__option-title-text--font-size'
  },
  'text-line-height': {
    token: 'drop-menu-text-line-height',
    consumer: 'drop-menu.option-title-text-line-height',
    property: 'line-height',
    selector: '.wd-drop-menu__option-title-text--line-height'
  }
} as const satisfies ThemeRoleMap
