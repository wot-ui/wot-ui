import type { CSSProperties } from 'vue'
import type { SkeletonRowCol, SkeletonRowColObj, SkeletonTheme } from './types'
import { addUnit, styleToString } from '../../common/props'

/** Skeleton 的结构令牌值，颜色/尺寸/圆角由已解析组件令牌提供。 */
export interface SkeletonTokenValues {
  /** skeleton-row-margin-bottom */
  readonly rowMarginBottom: string
  /** skeleton-col-bg */
  readonly colBackground: string
  /** skeleton-text-height */
  readonly textHeight: string
  /** skeleton-rect-height */
  readonly rectHeight: string
  /** skeleton-circle-height */
  readonly circleSize: string
  /** skeleton-text-border-radius */
  readonly textBorderRadius: string
  /** skeleton-rect-border-radius */
  readonly rectBorderRadius: string
  /** skeleton-circle-border-radius */
  readonly circleBorderRadius: string
  /** skeleton-animation-gradient */
  readonly gradient: string
  /** skeleton-animation-flashed */
  readonly flashed: string
  /** 零间距，用于最后一行显式归零 */
  readonly zero: string
}

/** 解析后的单列：类型只用于 class 标记，尺寸/颜色/圆角全部落在内联样式。 */
export interface ParsedSkeletonCol {
  readonly type: string
  readonly style: string
}

export type ParsedSkeletonRow = ParsedSkeletonCol[]

/**
 * 旧源码主题映射：
 * avatar 64px 圆形、image 64px 矩形、text 24%/76% 两列、paragraph 三整行加 55% 尾行。
 * 映射值只读，解析时为每列新建对象，不修改这里的常量。
 */
const THEME_MAP: Record<SkeletonTheme, readonly SkeletonRowCol[]> = {
  avatar: [{ type: 'circle', height: '64px', width: '64px' }],
  image: [{ type: 'rect', height: '64px', width: '64px' }],
  text: [
    1,
    [
      { width: '24%', height: '16px', marginRight: '16px' },
      { width: '76%', height: '16px' }
    ]
  ],
  paragraph: [1, 1, 1, { width: '55%' }]
}

/** 非空 rowCol 优先 theme；未知 theme 回退 text，避免旧版对 undefined 主题取 spread 时抛错。 */
export function resolveRowCol(rowCol: readonly SkeletonRowCol[] | undefined, theme: string): readonly SkeletonRowCol[] {
  if (Array.isArray(rowCol) && rowCol.length > 0) return rowCol
  return THEME_MAP[theme as SkeletonTheme] || THEME_MAP.text
}

/** 尺寸/间距字段：有限数值补 px，百分比、已有单位与 calc 原样保留。 */
function readLength(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'number') return Number.isFinite(value) ? addUnit(value) : null
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text || /^[+-]?(?:nan|infinity)$/i.test(text)) return null
  const numericValue = Number(text)
  if (Number.isFinite(numericValue)) return `${text}px`
  return text
}

/** 颜色字段不做 addUnit；空值跳过，避免输出 width:; 之类的无效样式。 */
function readColor(value: unknown): string | null {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  return text || null
}

/** 已知类型沿用旧 CSS：text/rect 宽度 100%，circle 固定正方形且不收缩；未知类型只保留基础样式。 */
function typeStyle(type: string, tokens: SkeletonTokenValues): Record<string, string> {
  if (type === 'circle') {
    return {
      width: tokens.circleSize,
      height: tokens.circleSize,
      'border-radius': tokens.circleBorderRadius,
      'flex-shrink': '0'
    }
  }
  if (type === 'rect') {
    return { width: '100%', height: tokens.rectHeight, 'border-radius': tokens.rectBorderRadius }
  }
  if (type === 'text') {
    return { width: '100%', height: tokens.textHeight, 'border-radius': tokens.textBorderRadius }
  }
  return {}
}

const DIMENSION_FIELDS: ReadonlyArray<readonly [keyof SkeletonRowColObj, string]> = [
  ['width', 'width'],
  ['height', 'height'],
  ['margin', 'margin'],
  ['marginLeft', 'margin-left'],
  ['marginRight', 'margin-right'],
  ['borderRadius', 'border-radius']
]

/** 单列解析：基础背景/圆角 → 类型默认尺寸 → 旧版字段顺序覆盖，全程只读用户对象。 */
function parseCol(source: SkeletonRowColObj | null | undefined, tokens: SkeletonTokenValues): ParsedSkeletonCol {
  const col: SkeletonRowColObj = source && typeof source === 'object' ? source : {}
  const type = typeof col.type === 'string' && col.type ? col.type : 'text'
  const style: Record<string, string> = {
    'border-radius': tokens.textBorderRadius
  }
  Object.assign(style, typeStyle(type, tokens))

  // 旧版顺序：size 先设置宽高，随后 width/height 覆盖。
  const size = readLength(col.size)
  if (size) {
    style.width = size
    style.height = size
  }
  for (const [field, cssName] of DIMENSION_FIELDS) {
    const value = readLength(col[field])
    if (value) style[cssName] = value
  }
  // 保留 background shorthand（含渐变/图片），backgroundColor 只覆盖颜色部分。
  const background = readColor(col.background)
  if (background) style.background = background
  const backgroundColor = readColor(col.backgroundColor)
  if (backgroundColor) style['background-color'] = backgroundColor
  else if (!background) style['background-color'] = tokens.colBackground

  // 已验收落点由 SCSS 单层变量接管，令牌返回空串时不写 `height:;` 之类的无效声明。
  const filtered: Record<string, string> = {}
  for (const [property, value] of Object.entries(style)) if (value) filtered[property] = value
  return { type, style: styleToString(filtered) }
}

/** number 行在旧实现中只生成一列 text；对象一行一列；数组一行多列。 */
export function parseSkeletonRows(items: readonly SkeletonRowCol[], tokens: SkeletonTokenValues): ParsedSkeletonRow[] {
  return items.map((item) => {
    if (typeof item === 'number') return [parseCol(undefined, tokens)]
    if (Array.isArray(item)) return item.map((col) => parseCol(col, tokens))
    return [parseCol(item, tokens)]
  })
}

/**
 * customClass 三种形态归一为字符串。
 * 旧模板用字符串插值拼接 customClass，数组/对象会被转成 "a,b"/"[object Object]"；
 * 这里按声明语义展开，避免把非法 class 写进 DOM。
 */
export function normalizeClass(value: unknown): string {
  if (!value) return ''
  if (typeof value === 'string') return value.trim()
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeClass(item))
      .filter(Boolean)
      .join(' ')
  }
  if (typeof value === 'object') {
    return Object.keys(value as Record<string, unknown>)
      .filter((key) => Boolean((value as Record<string, unknown>)[key]))
      .join(' ')
  }
  return ''
}

const UNITLESS_PROPERTIES = new Set([
  'animation-iteration-count',
  'column-count',
  'columns',
  'flex',
  'flex-grow',
  'flex-shrink',
  'font-weight',
  'grid-column',
  'grid-row',
  'line-height',
  'opacity',
  'order',
  'tab-size',
  'z-index',
  'zoom'
])

function toKebabCase(name: string): string {
  if (name.startsWith('--')) return name
  return name.replace(/^[A-Z]/, (char) => `-${char.toLowerCase()}`).replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)
}

function formatStyleValue(name: string, value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  if (Array.isArray(value)) {
    const text = value
      .filter((item) => item !== undefined && item !== null && item !== '')
      .map((item) => String(item))
      .join(', ')
    return text || null
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null
    return UNITLESS_PROPERTIES.has(name) || name.startsWith('--') ? String(value) : `${value}px`
  }
  if (typeof value === 'string') {
    const text = value.trim()
    return text || null
  }
  return null
}

/** 对象/字符串 customStyle 统一成根节点可用的样式串，最后由它覆盖组件内部样式。 */
export function normalizeCustomStyle(value: CSSProperties | string | undefined | null): string {
  if (!value) return ''
  if (typeof value === 'string') {
    const text = value.trim()
    return text ? (text.endsWith(';') ? text : `${text};`) : ''
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeCustomStyle(item))
      .filter(Boolean)
      .join('')
  }
  const style: Record<string, string> = {}
  for (const [name, raw] of Object.entries(value)) {
    const cssName = toKebabCase(name)
    const text = formatStyleValue(cssName, raw)
    if (text) style[cssName] = text
  }
  return styleToString(style)
}
