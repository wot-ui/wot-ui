// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const sliderTheme = {
  'bar-bg': { token: 'slider-bar-bg', consumer: 'slider.bar', property: 'background-color', selector: '.wd-slider__bar--bg' },
  'bar-height-capsule': { token: 'slider-bar-height-capsule', consumer: 'slider.bar', property: 'height', selector: '.wd-slider__bar--capsule' },
  'bar-height-capsule-vertical': {
    token: 'slider-bar-height-capsule',
    consumer: 'slider.bar',
    property: 'width',
    selector: '.wd-slider__bar--capsule-vertical'
  },
  'bar-radius': { token: 'slider-bar-radius', consumer: 'slider.bar', property: 'border-radius', selector: '.wd-slider__bar--radius' },
  'dot-bg': { token: 'slider-dot-bg', consumer: 'slider.dot', property: 'background-color', selector: '.wd-slider__dot-slider--bg' },
  'dot-popover-color': {
    token: 'slider-dot-popover-color',
    consumer: 'slider.popover-text',
    property: 'color',
    selector: '.wd-slider__dot-popover-text--color'
  },
  'dot-popover-duration-enter': {
    token: 'slider-dot-popover-duration-enter',
    consumer: 'slider.popover',
    property: 'transition',
    selector: '.wd-slider__enter-duration-probe'
  },
  'dot-popover-duration-exit': {
    token: 'slider-dot-popover-duration-exit',
    consumer: 'slider.popover',
    property: 'transition',
    selector: '.wd-slider__exit-duration-probe'
  },
  'dot-popover-easing-enter': {
    token: 'slider-dot-popover-easing-enter',
    consumer: 'slider.popover',
    property: 'transition',
    selector: '.wd-slider__enter-easing-probe'
  },
  'dot-popover-easing-exit': {
    token: 'slider-dot-popover-easing-exit',
    consumer: 'slider.popover',
    property: 'transition',
    selector: '.wd-slider__exit-easing-probe'
  },
  'dot-popover-font-size': {
    token: 'slider-dot-popover-font-size',
    consumer: 'slider.popover-text',
    property: 'font-size',
    selector: '.wd-slider__dot-popover-text--font-size'
  },
  'dot-popover-line-height': {
    token: 'slider-dot-popover-line-height',
    consumer: 'slider.popover-text',
    property: 'line-height',
    selector: '.wd-slider__dot-popover-text--line-height'
  },
  'dot-popover-padding': {
    token: 'slider-dot-popover-padding',
    consumer: 'slider.popover-text',
    property: 'padding',
    selector: '.wd-slider__dot-popover-text--padding'
  },
  'dot-popover-radius': {
    token: 'slider-dot-popover-radius',
    consumer: 'slider.popover-text',
    property: 'border-radius',
    selector: '.wd-slider__dot-popover-text--radius'
  },
  'dot-shadow': { token: 'slider-dot-shadow', consumer: 'slider.dot', property: 'box-shadow', selector: '.wd-slider__dot-slider--shadow' },
  'extreme-bottom': {
    token: 'slider-extreme-spacing',
    consumer: 'slider.bar',
    property: 'margin-bottom',
    selector: '.wd-slider__bar--extreme-vertical'
  },
  'extreme-left': { token: 'slider-extreme-spacing', consumer: 'slider.bar', property: 'margin-left', selector: '.wd-slider__bar--extreme' },
  'extreme-right': { token: 'slider-extreme-spacing', consumer: 'slider.bar', property: 'margin-right', selector: '.wd-slider__bar--extreme' },
  'extreme-top': { token: 'slider-extreme-spacing', consumer: 'slider.bar', property: 'margin-top', selector: '.wd-slider__bar--extreme-vertical' },
  'line-bg': { token: 'slider-line-bg', consumer: 'slider.line', property: 'background-color', selector: '.wd-slider__line--bg' },
  'line-disabled-opacity': { token: 'slider-opacity-disabled', consumer: 'slider.line', property: 'opacity', selector: '.wd-slider__line--disabled' },
  'line-height-capsule': { token: 'slider-line-height-capsule', consumer: 'slider.line', property: 'height', selector: '.wd-slider__line--capsule' },
  'line-height-capsule-vertical': {
    token: 'slider-line-height-capsule',
    consumer: 'slider.line',
    property: 'width',
    selector: '.wd-slider__line--capsule-vertical'
  },
  'line-radius': { token: 'slider-bar-radius', consumer: 'slider.line', property: 'border-radius', selector: '.wd-slider__line--radius' },
  'marks-capsule-padding-vertical': {
    token: 'slider-marks-extra-capsule-padding',
    consumer: 'slider.root',
    property: 'padding-left',
    selector: '.wd-slider--marks-capsule-padding-vertical'
  },
  'marks-desc-capsule-spacing': {
    token: 'slider-marks-desc-capsule-spacing',
    consumer: 'slider.scale-desc',
    property: 'top',
    selector: '.wd-slider__scale-desc--capsule-spacing'
  },
  'marks-desc-capsule-spacing-vertical': {
    token: 'slider-marks-desc-capsule-spacing',
    consumer: 'slider.scale-desc',
    property: 'right',
    selector: '.wd-slider__scale-desc--capsule-spacing-vertical'
  },
  'marks-desc-spacing': {
    token: 'slider-marks-desc-spacing',
    consumer: 'slider.scale-desc',
    property: 'top',
    selector: '.wd-slider__scale-desc--spacing'
  },
  'marks-desc-spacing-vertical': {
    token: 'slider-marks-desc-spacing',
    consumer: 'slider.scale-desc',
    property: 'right',
    selector: '.wd-slider__scale-desc--spacing-vertical'
  },
  'marks-extra-capsule-padding': {
    token: 'slider-marks-extra-capsule-padding',
    consumer: 'slider.root',
    property: 'padding-bottom',
    selector: '.wd-slider--marks-capsule-padding'
  },
  'marks-extra-padding': {
    token: 'slider-marks-extra-padding',
    consumer: 'slider.root',
    property: 'padding-bottom',
    selector: '.wd-slider--marks-padding'
  },
  'marks-padding-vertical': {
    token: 'slider-marks-extra-padding',
    consumer: 'slider.root',
    property: 'padding-left',
    selector: '.wd-slider--marks-padding-vertical'
  },
  'popover-arrow-bg': {
    token: 'slider-dot-popover-bg',
    consumer: 'slider.popover-arrow',
    property: 'background-color',
    selector: '.wd-slider__dot-popover-arrow--bg'
  },
  'popover-text-bg': {
    token: 'slider-dot-popover-bg',
    consumer: 'slider.popover-text',
    property: 'background-color',
    selector: '.wd-slider__dot-popover-text--bg'
  },
  'root-disabled-opacity': { token: 'slider-opacity-disabled', consumer: 'slider.root', property: 'opacity', selector: '.wd-slider--disabled' },
  'scale-bg': { token: 'slider-scale-bg', consumer: 'slider.scale', property: 'background-color', selector: '.wd-slider__scale-item--bg' },
  'scale-bg-active': {
    token: 'slider-scale-bg-active',
    consumer: 'slider.scale',
    property: 'background-color',
    selector: '.wd-slider__scale-item--bg-active'
  },
  'scale-border-radius': {
    token: 'slider-scale-border-radius',
    consumer: 'slider.scale',
    property: 'border-radius',
    selector: '.wd-slider__scale-item--radius'
  },
  'scale-capsule-bg': {
    token: 'slider-scale-capsule-bg',
    consumer: 'slider.scale',
    property: 'background-color',
    selector: '.wd-slider__scale-item--capsule-bg'
  },
  'scale-capsule-border-radius': {
    token: 'slider-scale-capsule-border-radius',
    consumer: 'slider.scale',
    property: 'border-radius',
    selector: '.wd-slider__scale-item--capsule-radius'
  },
  'scale-capsule-width': {
    token: 'slider-scale-capsule-width',
    consumer: 'slider.scale',
    property: 'width',
    selector: '.wd-slider__scale-item--capsule-width'
  },
  'scale-capsule-width-vertical': {
    token: 'slider-scale-capsule-width',
    consumer: 'slider.scale',
    property: 'height',
    selector: '.wd-slider__scale-item--capsule-width-vertical'
  },
  'scale-desc-color': {
    token: 'slider-scale-desc-color',
    consumer: 'slider.scale-desc-text',
    property: 'color',
    selector: '.wd-slider__scale-desc-text--color'
  },
  'scale-desc-font-size': {
    token: 'slider-scale-desc-font-size',
    consumer: 'slider.scale-desc-text',
    property: 'font-size',
    selector: '.wd-slider__scale-desc-text--font-size'
  },
  'scale-desc-line-height': {
    token: 'slider-scale-desc-line-height',
    consumer: 'slider.scale-desc-text',
    property: 'line-height',
    selector: '.wd-slider__scale-desc-text--line-height'
  },
  'scale-disabled-opacity': {
    token: 'slider-opacity-disabled',
    consumer: 'slider.scale',
    property: 'opacity',
    selector: '.wd-slider__scale-item--disabled'
  },
  'scale-size-height': { token: 'slider-scale-size', consumer: 'slider.scale', property: 'height', selector: '.wd-slider__scale-item--size' },
  'scale-size-width': { token: 'slider-scale-size', consumer: 'slider.scale', property: 'width', selector: '.wd-slider__scale-item--size' },
  'value-color': { token: 'slider-value-color', consumer: 'slider.value', property: 'color', selector: '.wd-slider__value--color' },
  'value-font-size': { token: 'slider-value-font-size', consumer: 'slider.value', property: 'font-size', selector: '.wd-slider__value--font-size' }
} as const satisfies ThemeRoleMap
