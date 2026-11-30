import type { PickerColumns } from '../wd-picker-view/types'

function isPlainObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function cloneValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneValue)
  if (isPlainObject(value)) {
    const copy: Record<string, any> = {}
    Object.keys(value).forEach((key) => {
      copy[key] = cloneValue(value[key])
    })
    return copy
  }
  return value
}

/**
 * 深拷贝列数据，作为弹窗草稿。
 *
 * PickerView 自身已经不会修改外部 columns；这里仍保持旧版 open 时复制草稿的行为，
 * 使打开期间的列数据与父级对象解耦。
 */
export function clonePickerColumns(columns: PickerColumns): PickerColumns {
  return cloneValue(Array.isArray(columns) ? columns : []) as PickerColumns
}
