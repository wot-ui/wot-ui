// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const searchTheme = {
  bg: { token: 'search-bg', consumer: 'search.root', property: 'background-color', selector: '.wd-search--bg' },
  'block-bg': { token: 'search-input-bg', consumer: 'search.block', property: 'background-color', selector: '.wd-search__block--bg' },
  'block-light-bg': {
    token: 'search-light-block-bg',
    consumer: 'search.block',
    property: 'background-color',
    selector: '.wd-search__block--light-bg'
  },
  'block-margin-right': {
    token: 'search-block-margin-right',
    consumer: 'search.block',
    property: 'margin-right',
    selector: '.wd-search__block--margin-right'
  },
  'block-plain-bg': {
    token: 'search-plain-block-bg',
    consumer: 'search.block',
    property: 'background-color',
    selector: '.wd-search__block--plain-bg'
  },
  'block-radius': { token: 'search-input-radius', consumer: 'search.block', property: 'border-radius', selector: '.wd-search__block--radius' },
  'cancel-color': { token: 'search-cancel-color', consumer: 'search.cancel', property: 'color', selector: '.wd-search__cancel-text--color' },
  'cancel-font-size': {
    token: 'search-cancel-font-size',
    consumer: 'search.cancel',
    property: 'font-size',
    selector: '.wd-search__cancel-text--font-size'
  },
  'cancel-line-height': {
    token: 'search-cancel-line-height',
    consumer: 'search.cancel',
    property: 'line-height',
    selector: '.wd-search__cancel-text--line-height'
  },
  'clear-icon-color': {
    token: 'search-clear-icon-color',
    consumer: 'search.clear-icon',
    property: 'color',
    selector: '.wd-search__clear-icon--color'
  },
  'clear-icon-font-size': {
    token: 'search-clear-icon-size',
    consumer: 'search.clear-icon',
    property: 'font-size',
    selector: '.wd-search__clear-icon--font-size'
  },
  'clear-icon-height': {
    token: 'search-clear-icon-size',
    consumer: 'search.clear-icon',
    property: 'height',
    selector: '.wd-search__clear-icon--height'
  },
  'clear-icon-margin-left': {
    token: 'search-clear-icon-margin-left',
    consumer: 'search.clear-gap',
    property: 'margin-left',
    selector: '.wd-search__clear--margin-left'
  },
  'clear-icon-width': {
    token: 'search-clear-icon-size',
    consumer: 'search.clear-icon',
    property: 'width',
    selector: '.wd-search__clear-icon--width'
  },
  'cover-bg': { token: 'search-cover-bg', consumer: 'search.cover', property: 'background-color', selector: '.wd-search__cover--bg' },
  'cover-font-size': { token: 'search-input-font-size', consumer: 'search.cover', property: 'font-size', selector: '.wd-search__cover--font-size' },
  'cover-height': { token: 'search-input-height', consumer: 'search.cover', property: 'height', selector: '.wd-search__cover--height' },
  'cover-icon-margin-right': {
    token: 'search-left-icon-margin-right',
    consumer: 'search.cover-icon',
    property: 'margin-right',
    selector: '.wd-search__cover-icon--margin-right'
  },
  'cover-line-height': {
    token: 'search-input-height',
    consumer: 'search.cover',
    property: 'line-height',
    selector: '.wd-search__cover--line-height'
  },
  'cover-radius': { token: 'search-input-radius', consumer: 'search.cover', property: 'border-radius', selector: '.wd-search__cover--radius' },
  'field-padding': { token: 'search-field-padding', consumer: 'search.field', property: 'padding', selector: '.wd-search__field--padding' },
  'icon-color': { token: 'search-icon-color', consumer: 'search.icon', property: 'color', selector: '.wd-search__search-icon--color' },
  'input-color': { token: 'search-input-color', consumer: 'search.input', property: 'color', selector: '.wd-search__input--color' },
  'input-font-size': { token: 'search-input-font-size', consumer: 'search.input', property: 'font-size', selector: '.wd-search__input--font-size' },
  'input-height': { token: 'search-input-height', consumer: 'search.input', property: 'height', selector: '.wd-search__input--height' },
  'input-line-height': {
    token: 'search-input-line-height',
    consumer: 'search.input',
    property: 'line-height',
    selector: '.wd-search__input--line-height'
  },
  'left-icon-margin-right': {
    token: 'search-left-icon-margin-right',
    consumer: 'search.left-icon',
    property: 'margin-right',
    selector: '.wd-search__left-icon--margin-right'
  },
  'light-bg': { token: 'search-light-bg', consumer: 'search.root', property: 'background-color', selector: '.wd-search--light-bg' },
  'light-cover-bg': {
    token: 'search-light-cover-bg',
    consumer: 'search.cover',
    property: 'background-color',
    selector: '.wd-search__cover--light-bg'
  },
  padding: { token: 'search-padding', consumer: 'search.root', property: 'padding', selector: '.wd-search--padding' },
  'placeholder-color': {
    token: 'search-placeholder-color',
    consumer: 'search.cover-text',
    property: 'color',
    selector: '.wd-search__cover-text--color'
  },
  'placeholder-font-size': {
    token: 'search-placeholder-font-size',
    consumer: 'search.cover-text',
    property: 'font-size',
    selector: '.wd-search__cover-text--font-size'
  },
  'placeholder-line-height': {
    token: 'search-placeholder-line-height',
    consumer: 'search.cover-text',
    property: 'line-height',
    selector: '.wd-search__cover-text--line-height'
  },
  'plain-bg': { token: 'search-plain-bg', consumer: 'search.root', property: 'background-color', selector: '.wd-search--plain-bg' },
  'plain-block-border-color': {
    token: 'search-plain-block-border-color',
    consumer: 'search.block',
    property: 'border-color',
    selector: '.wd-search__block--plain-border'
  },
  'plain-cover-bg': {
    token: 'search-plain-cover-bg',
    consumer: 'search.cover',
    property: 'background-color',
    selector: '.wd-search__cover--plain-bg'
  },
  'search-icon-font-size': {
    token: 'search-icon-size',
    consumer: 'search.icon',
    property: 'font-size',
    selector: '.wd-search__search-icon--font-size'
  },
  'search-icon-height': { token: 'search-icon-size', consumer: 'search.icon', property: 'height', selector: '.wd-search__search-icon--height' },
  'search-icon-width': { token: 'search-icon-size', consumer: 'search.icon', property: 'width', selector: '.wd-search__search-icon--width' }
} as const satisfies ThemeRoleMap
