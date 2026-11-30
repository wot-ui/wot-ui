import type { DropMenuItemOption, DropMenuItemValue } from './types'

/** 对象取显式 valueKey；primitive 保留旧版运行时兜底，但不在公共类型中声明。 */
export function readOptionValue(item: DropMenuItemOption | string | number, valueKey: string): DropMenuItemValue | undefined {
  if (item !== null && typeof item === 'object') {
    const value = (item as Record<string, unknown>)[valueKey]
    return typeof value === 'string' || typeof value === 'number' ? value : undefined
  }
  return typeof item === 'string' || typeof item === 'number' ? item : undefined
}

/**
 * 展示文本：对象优先非空 labelKey，缺失时退回 valueKey 的文本；
 * 不再像旧版那样直接渲染 `[object Object]`。primitive 直接转字符串。
 */
export function readOptionLabel(item: DropMenuItemOption | string | number, labelKey: string, valueKey: string): string {
  if (item === null || typeof item !== 'object') return typeof item === 'string' || typeof item === 'number' ? String(item) : ''
  const label = (item as Record<string, unknown>)[labelKey]
  if (typeof label === 'string' || typeof label === 'number') {
    if (String(label) !== '') return String(label)
  }
  const value = readOptionValue(item, valueKey)
  return value === undefined ? '' : String(value)
}

/** 说明文本只读取对象上的 tipKey；空字符串视为未设置。 */
export function readOptionTip(item: DropMenuItemOption | string | number, tipKey: string): string {
  if (item === null || typeof item !== 'object') return ''
  const tip = (item as Record<string, unknown>)[tipKey]
  return typeof tip === 'string' || typeof tip === 'number' ? String(tip) : ''
}

export interface DropMenuItemTitleSource {
  title?: string
  modelValue?: DropMenuItemValue
  options: readonly (DropMenuItemOption | string | number)[]
  valueKey: string
  labelKey: string
}

export interface DropMenuItemTitleResult {
  text: string
  /** true 表示标题来自非空 title 或命中的选项。 */
  matched: boolean
}

/**
 * 标题规则：非空 title 优先；否则按 valueKey 严格 `===` 匹配。
 * 空字符串和 0 都参与严格匹配，这是旧版 choose 与标题展示不一致的修复基准。
 * 没有 modelValue 或没有匹配项时返回空态，避免渲染 undefined 对象。
 */
export function resolveOptionTitle(source: DropMenuItemTitleSource): DropMenuItemTitleResult {
  if (typeof source.title === 'string' && source.title !== '') return { text: source.title, matched: true }
  if (source.modelValue === undefined || source.modelValue === null) return { text: '', matched: false }
  for (const option of source.options) {
    if (readOptionValue(option, source.valueKey) === source.modelValue) {
      return { text: readOptionLabel(option, source.labelKey, source.valueKey), matched: true }
    }
  }
  return { text: '', matched: false }
}
