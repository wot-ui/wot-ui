/**
 * 旧 Icon 同时支持 classPrefix 与 cssIcon（CSS 类图标）；x Icon 目前只有 name/color/size。
 * 本文件把 classPrefix/cssIcon 的判定收敛为纯逻辑：
 * - 内置图标名与图片路径继续走 wd-icon；
 * - CSS 类图标只在 Web/H5 由使用者全局样式生效，App/微信小程序无法命中（样式隔离），
 *   组件不修改共享 Icon，也不把类名当成内置图标名。
 */

import type { SlideVerifyIconMode } from './types'

/** 旧 Icon 的默认 classPrefix；该值等价于内置图标，不当作自定义类图标。 */
export const SLIDE_VERIFY_DEFAULT_ICON_PREFIX = 'wd-icon'

/** 非 Web 平台的一次性提示；不阻塞内置图标与插槽用法。 */
export const SLIDE_VERIFY_CLASS_ICON_WARNING =
  '[wd-slide-verify] 当前平台不支持 iconPrefix/cssIcon 类图标：Icon 仅有 name/color/size，且组件样式隔离无法命中使用者全局类。请改用内置图标名、图片路径，或 icon / success-icon 插槽。'

export interface SlideVerifyIconInput {
  /** 图标名或图片路径 */
  name: string
  /** 旧 cssIcon 输入：true 表示 name 即类名，字符串表示该字符串即类名 */
  cssIcon: boolean | string
  /** 旧 iconPrefix 输入 */
  iconPrefix?: string
}

/** 图片路径（含 '/'）始终走 wd-icon 的 image 分支，不受 classPrefix 影响。 */
export function isSlideVerifyImageIcon(name: unknown): boolean {
  return typeof name === 'string' && name.includes('/')
}

export function resolveSlideVerifyIconMode(input: SlideVerifyIconInput): SlideVerifyIconMode {
  const name = typeof input.name === 'string' ? input.name : ''
  if (isSlideVerifyImageIcon(name)) return 'icon'
  const cssIcon = input.cssIcon
  const cssEnabled = typeof cssIcon === 'string' ? cssIcon !== '' : cssIcon === true
  if (cssEnabled) return 'class'
  const prefix = typeof input.iconPrefix === 'string' ? input.iconPrefix : ''
  if (prefix !== '' && prefix !== SLIDE_VERIFY_DEFAULT_ICON_PREFIX) return 'class'
  return 'icon'
}

/**
 * 复刻旧 Icon 的类名拼接：
 * - cssIcon 为字符串：只输出 `wd-icon--css` 与该字符串；
 * - cssIcon 为 true：输出 `wd-icon--css` 与 name；
 * - 自定义 classPrefix：输出前缀与前缀-name（与旧版完全一致）。
 */
export function resolveSlideVerifyIconClasses(input: SlideVerifyIconInput): string[] {
  const name = typeof input.name === 'string' ? input.name : ''
  const cssIcon = input.cssIcon
  if (typeof cssIcon === 'string' && cssIcon !== '') {
    return ['wd-icon--css', cssIcon]
  }
  if (cssIcon === true) {
    return name === '' ? ['wd-icon--css'] : ['wd-icon--css', name]
  }
  const prefix = typeof input.iconPrefix === 'string' ? input.iconPrefix : ''
  if (prefix !== '' && prefix !== SLIDE_VERIFY_DEFAULT_ICON_PREFIX) {
    return [prefix, `${prefix}-${name}`]
  }
  return []
}

/**
 * 类图标只在存在 DOM 的 Web/H5 运行时可被使用者全局 CSS 命中；
 * App 原生渲染与微信小程序均无 document，组件样式隔离也不会暴露内部节点。
 * 参数只为可测试性保留，默认使用真实运行环境判断。
 */
export function isSlideVerifyClassIconSupported(hasDocument: boolean = typeof document !== 'undefined'): boolean {
  return hasDocument
}

/**
 * 解析图标尺寸：
 * - 未设置、空串、0、负数、非有限值都回落到组件内置 20px（旧 Icon 对 0 也是 falsy，继承组件样式）；
 * - 数字按 px，数字字符串补 px，其它合法单位原样保留；
 * - 无法识别时不输出 NaN。
 */
export function resolveSlideVerifyIconSize(value: string | number | undefined | null, fallback: string): string {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? `${value}px` : fallback
  }
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (trimmed === '') return fallback
  const match = /^(\d+(?:\.\d+)?)([a-z%]*)$/i.exec(trimmed)
  if (!match) return fallback
  const size = Number(match[1])
  if (!Number.isFinite(size) || size <= 0) return fallback
  return `${match[1]}${match[2] || 'px'}`
}
