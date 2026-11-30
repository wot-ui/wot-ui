// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const datetimePickerTheme = {
  'action-color': {
    token: 'datetime-picker-action-color',
    consumer: 'datetime-picker.action-text',
    property: 'color',
    selector: '.wd-datetime-picker__action-text'
  },
  'action-font-size': {
    token: 'datetime-picker-action-font-size',
    consumer: 'datetime-picker.action-text',
    property: 'font-size',
    selector: '.wd-datetime-picker__action-text'
  },
  'action-line-height': {
    token: 'datetime-picker-action-line-height',
    consumer: 'datetime-picker.action-text',
    property: 'line-height',
    selector: '.wd-datetime-picker__action-text'
  },
  'range-font-size': {
    token: 'datetime-picker-range-font-size',
    consumer: 'datetime-picker.range',
    property: 'font-size',
    selector: '.wd-datetime-picker__range'
  },
  'range-item-color': {
    token: 'datetime-picker-range-item-color',
    consumer: 'datetime-picker.range-text-active',
    property: 'color',
    selector: '.wd-datetime-picker__range-text--active'
  },
  'range-item-font-size': {
    token: 'datetime-picker-range-item-font-size',
    consumer: 'datetime-picker.range-text',
    property: 'font-size',
    selector: '.wd-datetime-picker__range-text'
  },
  'range-item-font-weight': {
    token: 'datetime-picker-range-item-font-weight',
    consumer: 'datetime-picker.range-text',
    property: 'font-weight',
    selector: '.wd-datetime-picker__range-text'
  },
  'range-item-line-color': {
    token: 'datetime-picker-range-item-line-color',
    consumer: 'datetime-picker.range-item-active',
    property: 'border-bottom-color',
    selector: '.wd-datetime-picker__range-item--active'
  },
  'range-item-line-height': {
    token: 'datetime-picker-range-item-line-height',
    consumer: 'datetime-picker.range-text',
    property: 'line-height',
    selector: '.wd-datetime-picker__range-text'
  },
  'range-item-line-placeholder-color': {
    token: 'datetime-picker-range-item-line-placeholder-color',
    consumer: 'datetime-picker.range-item-placeholder',
    property: 'border-bottom-color',
    selector: '.wd-datetime-picker__range-item--placeholder'
  },
  'range-item-padding': {
    token: 'datetime-picker-range-item-padding',
    consumer: 'datetime-picker.range-item',
    property: 'padding',
    selector: '.wd-datetime-picker__range-item'
  },
  'range-item-placeholder-color': {
    token: 'datetime-picker-range-item-placeholder-color',
    consumer: 'datetime-picker.range-text-placeholder',
    property: 'color',
    selector: '.wd-datetime-picker__range-text--placeholder'
  },
  'range-padding': {
    token: 'datetime-picker-range-padding',
    consumer: 'datetime-picker.range',
    property: 'padding',
    selector: '.wd-datetime-picker__range'
  },
  'range-separator-color': {
    token: 'datetime-picker-range-separator-color',
    consumer: 'datetime-picker.range-separator',
    property: 'background-color',
    selector: '.wd-datetime-picker__range-separator'
  },
  'range-separator-height': {
    token: 'datetime-picker-range-separator-height',
    consumer: 'datetime-picker.range-separator',
    property: 'height',
    selector: '.wd-datetime-picker__range-separator'
  },
  'range-separator-margin': {
    token: 'datetime-picker-range-separator-margin',
    consumer: 'datetime-picker.range-separator',
    property: 'margin',
    selector: '.wd-datetime-picker__range-separator'
  },
  'range-separator-width': {
    token: 'datetime-picker-range-separator-width',
    consumer: 'datetime-picker.range-separator',
    property: 'width',
    selector: '.wd-datetime-picker__range-separator'
  },
  'title-color': {
    token: 'datetime-picker-title-color',
    consumer: 'datetime-picker.title-text',
    property: 'color',
    selector: '.wd-datetime-picker__title-text'
  },
  'title-font-size': {
    token: 'datetime-picker-title-font-size',
    consumer: 'datetime-picker.title-text',
    property: 'font-size',
    selector: '.wd-datetime-picker__title-text'
  },
  'title-font-weight': {
    token: 'datetime-picker-title-font-weight',
    consumer: 'datetime-picker.title-text',
    property: 'font-weight',
    selector: '.wd-datetime-picker__title-text'
  },
  'title-height': {
    token: 'datetime-picker-title-height',
    consumer: 'datetime-picker.title',
    property: 'height',
    selector: '.wd-datetime-picker__title'
  },
  'title-line-height': {
    token: 'datetime-picker-title-line-height',
    consumer: 'datetime-picker.title-text',
    property: 'line-height',
    selector: '.wd-datetime-picker__title-text'
  },
  'title-padding': {
    token: 'datetime-picker-title-padding',
    consumer: 'datetime-picker.title',
    property: 'padding',
    selector: '.wd-datetime-picker__title'
  }
} as const satisfies ThemeRoleMap
