import type { SelectPickerOption, SelectPickerOptionValue, SelectPickerType, SelectPickerValue } from './types'

export interface SelectPickerTextPart {
  label: string
  active: boolean
}
export interface SelectPickerRow {
  option: SelectPickerOption
  value: SelectPickerOptionValue
  parts: SelectPickerTextPart[]
}

/** 草稿始终与外部数组分离；非法形状按旧多选语义归为空数组。 */
export function copySelectValue(value: SelectPickerValue, type: SelectPickerType): SelectPickerValue {
  if (type === 'checkbox') return Array.isArray(value) ? value.slice() : []
  return Array.isArray(value) ? '' : value
}

/** 普通子串匹配，保留大小写及所有重复命中，不让正则符号改变搜索语义。 */
export function splitSelectLabel(label: string, query: string): SelectPickerTextPart[] {
  if (!query) return [{ label, active: false }]
  const parts: SelectPickerTextPart[] = []
  let start = 0
  let index = label.indexOf(query, start)
  while (index !== -1) {
    if (index > start) parts.push({ label: label.slice(start, index), active: false })
    parts.push({ label: query, active: true })
    start = index + query.length
    index = label.indexOf(query, start)
  }
  if (start < label.length) parts.push({ label: label.slice(start), active: false })
  return parts
}

/** 搜索衍生行，不改写原 columns；确认 payload 始终返回原选项文本。 */
export function getSelectRows(columns: SelectPickerOption[], query: string, valueKey: string, labelKey: string): SelectPickerRow[] {
  return columns
    .filter((option) => String(option[labelKey] ?? '').includes(query))
    .map((option) => ({ option, value: option[valueKey], parts: splitSelectLabel(String(option[labelKey] ?? ''), query) }))
}

/** 旧组件用 Map，重复值最后一项生效；缺失值保留 value 与空 label。 */
export function getSelectItems(value: SelectPickerValue, columns: SelectPickerOption[], valueKey: string, labelKey: string) {
  const items = new Map<SelectPickerOptionValue | undefined, SelectPickerOption>()
  columns.forEach((option) => items.set(option[valueKey], option))
  const get = (key: SelectPickerOptionValue | undefined) => ({ ...(items.get(key) ?? { [valueKey]: key, [labelKey]: '' }) })
  return Array.isArray(value) ? value.map(get) : get(value)
}

let nextId = 0
/** 只生成节点身份，不依赖 Vue 私有实例 uid，不承担顺序计算。 */
export function createSelectPickerId() {
  return `wd-select-picker-${++nextId}`
}
