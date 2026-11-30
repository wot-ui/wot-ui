import { computed, ref } from 'vue'
import type { PickerColumn, PickerColumns, PickerOption, PickerValue } from './types'

/** 是否为普通对象（数组不算）。 */
export function isPickerObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 是否为数组。 */
export function isPickerArray(value: unknown): value is unknown[] {
  return Array.isArray(value)
}

function hasOwn(target: Record<string, any>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key)
}

/**
 * 把原始值或选项对象规范化为内部选项副本。
 *
 * 旧版会直接给传入对象补 `value`/`label`，属于外部副作用；这里改为浅拷贝后补齐，
 * 额外字段与对象引用语义（除 value/label 外）保持不变。
 */
export function normalizePickerOption(item: unknown, valueKey: string, labelKey: string): PickerOption {
  if (!isPickerObject(item)) {
    return { [valueKey]: item as PickerValue, [labelKey]: item as PickerValue }
  }
  const hasValue = hasOwn(item, valueKey)
  const hasLabel = hasOwn(item, labelKey)
  if (!hasValue && !hasLabel) {
    throw new Error(`[wd-picker-view] columns 选项缺少 ${valueKey} 与 ${labelKey}`)
  }
  const copy: PickerOption = { ...item }
  if (!hasLabel) copy[labelKey] = item[valueKey]
  if (!hasValue) copy[valueKey] = item[labelKey]
  return copy
}

/**
 * 把列数据格式化为二维选项数组。
 *
 * 空列（包括二维数组中的空列）不生成占位项，直接跳过；全部为空时返回 `[]`。
 * 一维数组同时出现原始值和对象时视为非法数据并抛错（旧版同样抛错，这里给出可读信息）。
 */
export function formatPickerColumns(columns: PickerColumns, valueKey: string, labelKey: string): PickerOption[][] {
  const source: unknown[] = isPickerArray(columns) ? columns : []
  if (!source.length) return []

  if (isPickerArray(source[0])) {
    const result: PickerOption[][] = []
    for (const column of source) {
      if (!isPickerArray(column)) {
        throw new Error('[wd-picker-view] columns 的二维列必须全部是数组')
      }
      const formatted = column.map((item) => normalizePickerOption(item, valueKey, labelKey))
      if (formatted.length) result.push(formatted)
    }
    return result
  }

  let hasObject = false
  let hasPrimitive = false
  for (const item of source) {
    if (isPickerObject(item)) hasObject = true
    else hasPrimitive = true
  }
  if (hasObject && hasPrimitive) {
    throw new Error('[wd-picker-view] columns 不能混用原始值与对象选项')
  }
  const formatted = source.map((item) => normalizePickerOption(item, valueKey, labelKey))
  return formatted.length ? [formatted] : []
}

/**
 * 判断是否树级联数据。
 *
 * 旧版只检查首项是否含 childrenKey；这里检查任一对象根节点，允许首项为叶子。
 * 仅当 cascade 开启时由调用方使用。
 */
export function isCascadeTree(columns: PickerColumns, childrenKey: string): boolean {
  const source: unknown[] = isPickerArray(columns) ? columns : []
  if (!source.length) return false
  if (isPickerArray(source[0])) return false
  return source.some((item) => isPickerObject(item) && isPickerArray(item[childrenKey]))
}

/** 递归复制树节点并补齐 value/label；不修改传入数据。 */
export function normalizeCascadeTree(columns: PickerColumn, valueKey: string, labelKey: string, childrenKey: string): PickerOption[] {
  const result: PickerOption[] = []
  for (const item of columns) {
    if (!isPickerObject(item)) {
      throw new Error('[wd-picker-view] 级联 columns 的每一级都必须是对象选项')
    }
    const copy = normalizePickerOption(item, valueKey, labelKey)
    const children = item[childrenKey]
    if (isPickerArray(children)) {
      copy[childrenKey] = normalizeCascadeTree(children as PickerColumn, valueKey, labelKey, childrenKey)
    }
    result.push(copy)
  }
  return result
}

/** 按 key 查找下标，使用 toString 匹配（1 与 '1' 等价）。 */
export function findPickerValueIndex(column: PickerOption[], value: PickerValue, valueKey: string): number {
  return column.findIndex((item) => item[valueKey] !== undefined && item[valueKey] !== null && String(item[valueKey]) === String(value))
}

/**
 * 把一个下标纠偏到允许选中的位置。
 *
 * 规则与旧版一致：优先向前找第一个可用项，找不到再向后；整列全禁用时保留当前下标并告警。
 * 空列返回 -1，调用方必须跳过，不能伪造选项。
 */
export function correctPickerIndex(column: PickerOption[], row: number, columnIndex = 0): number {
  if (!column.length) return -1
  const finite = typeof row === 'number' && Number.isFinite(row) ? Math.trunc(row) : 0
  const index = Math.min(Math.max(finite, 0), column.length - 1)
  if (!column[index].disabled) return index
  for (let previous = index - 1; previous >= 0; previous--) {
    if (!column[previous].disabled) return previous
  }
  for (let next = index + 1; next < column.length; next++) {
    if (!column[next].disabled) return next
  }
  console.warn(`[wd-picker-view] 第 ${columnIndex} 列所有选项均被禁用，保留禁用项下标 ${index}`)
  return index
}

/** 两列选中值是否等价（按 toString 比较）。 */
export function isSamePickerValues(left: PickerValue[], right: PickerValue[]): boolean {
  if (left.length !== right.length) return false
  return left.every((value, index) => String(value) === String(right[index]))
}

function normalizeValueList(value: PickerValue | PickerValue[] | undefined | null): PickerValue[] {
  if (isPickerArray(value)) return value.slice() as PickerValue[]
  if (value === undefined || value === null) return []
  return [value as PickerValue]
}

/** 深度复制选项数组（含 children），用于 getColumnsData。 */
export function clonePickerOptions(columns: PickerOption[][]): PickerOption[][] {
  const clone = (options: PickerOption[]): PickerOption[] =>
    options.map((item) => {
      const copy: PickerOption = { ...item }
      if (isPickerArray(item.children)) copy.children = clone(item.children as PickerOption[])
      return copy
    })
  return columns.map((column) => clone(column))
}

/** 级联解析结果：每层列数据与对应选中下标。 */
export type CascadeResolution = {
  columns: PickerOption[][]
  index: number[]
}

/**
 * 按选中值逐层展开级联列。
 *
 * 某层值缺失、无匹配或命中禁用项时回退到首个可用项，并继续向下展开；
 * 遇到无 children 的叶子即停止，不补空列、不伪造选项。
 */
export function resolveCascadeColumns(tree: PickerOption[], values: PickerValue[], valueKey: string, childrenKey: string): CascadeResolution {
  const columns: PickerOption[][] = []
  const index: number[] = []
  let level = tree
  let depth = 0
  while (level.length > 0) {
    columns.push(level)
    const target = values[depth]
    let row = target === undefined ? -1 : findPickerValueIndex(level, target, valueKey)
    if (row < 0) row = 0
    row = correctPickerIndex(level, row, depth)
    index.push(row)
    const item = level[row]
    const children = item ? item[childrenKey] : undefined
    if (!isPickerArray(children) || children.length === 0) break
    level = children as PickerOption[]
    depth++
  }
  return { columns, index }
}

/**
 * 用户改变某一列后重建级联列：变化列及之前沿用当前下标，之后的列回到首个可用项。
 */
export function updateCascadeSelection(
  tree: PickerOption[],
  changedColumnIndex: number,
  currentSelectedIndex: number[],
  childrenKey: string
): CascadeResolution {
  const columns: PickerOption[][] = []
  const index: number[] = []
  let level = tree
  let depth = 0
  while (level.length > 0) {
    columns.push(level)
    const raw = depth <= changedColumnIndex ? currentSelectedIndex[depth] : 0
    const row = correctPickerIndex(level, raw === undefined ? 0 : raw, depth)
    index.push(row)
    const item = level[row]
    const children = item ? item[childrenKey] : undefined
    if (!isPickerArray(children) || children.length === 0) break
    level = children as PickerOption[]
    depth++
  }
  return { columns, index }
}

/** 选择逻辑上下文；key 与 cascade 都通过 getter 读取，保证动态修改后立即生效。 */
export interface PickerSelectionOptions {
  getValueKey: () => string
  getLabelKey: () => string
  getChildrenKey: () => string
  getCascade: () => boolean
}

/**
 * PickerView 的列/选中状态管理。
 *
 * 与旧 `useSelection` 的差异：
 * - key、cascade 通过 getter 实时读取，不再捕获 setup 初值；
 * - 不修改外部 columns；
 * - 空列跳过、部分值补齐，所有对外数组与列保持同一长度。
 */
export function usePickerSelection(options: PickerSelectionOptions) {
  const formatColumns = ref<PickerOption[][]>([])
  const selectedIndex = ref<number[]>([])
  const cascadeTree = ref<PickerOption[]>([])

  const selectedOptions = computed<PickerOption[]>(() => {
    const result: PickerOption[] = []
    const columns = formatColumns.value
    selectedIndex.value.forEach((row, columnIndex) => {
      const item = columns[columnIndex] ? columns[columnIndex][row] : undefined
      if (item) result.push(item)
    })
    return result
  })

  const selectedValues = computed<PickerValue[]>(() => {
    const valueKey = options.getValueKey()
    return selectedOptions.value.map((item) => item[valueKey] as PickerValue)
  })

  const selectedLabels = computed<string[]>(() => {
    const labelKey = options.getLabelKey()
    return selectedOptions.value.map((item) => {
      const label = item[labelKey]
      return label === undefined || label === null ? '' : String(label)
    })
  })

  /**
   * 准备列数据。返回是否为树级联；树只先铺第一列，后续由选中值展开。
   */
  function prepareColumns(columns: PickerColumns): boolean {
    const childrenKey = options.getChildrenKey()
    if (options.getCascade() && isCascadeTree(columns, childrenKey)) {
      cascadeTree.value = normalizeCascadeTree(columns as PickerColumn, options.getValueKey(), options.getLabelKey(), childrenKey)
      formatColumns.value = cascadeTree.value.length ? [cascadeTree.value] : []
      return true
    }
    cascadeTree.value = []
    formatColumns.value = formatPickerColumns(columns, options.getValueKey(), options.getLabelKey())
    return false
  }

  /** 按值选中；非级联只映射到已有列，级联会按值重新展开列。 */
  function selectWithValue(value: PickerValue | PickerValue[] | undefined | null) {
    const values = normalizeValueList(value)
    if (options.getCascade() && cascadeTree.value.length > 0) {
      const resolution = resolveCascadeColumns(cascadeTree.value, values, options.getValueKey(), options.getChildrenKey())
      formatColumns.value = resolution.columns
      selectedIndex.value = resolution.index
      return
    }
    const columns = formatColumns.value
    if (!columns.length) {
      selectedIndex.value = []
      return
    }
    const index: number[] = []
    columns.forEach((column, columnIndex) => {
      const target = values[columnIndex]
      let row = target === undefined ? -1 : findPickerValueIndex(column, target, options.getValueKey())
      if (row < 0) row = 0
      index.push(correctPickerIndex(column, row, columnIndex))
    })
    selectedIndex.value = index
  }

  /** 对一组原生下标纠偏；长度始终与当前列数一致。 */
  function correctSelected(value: number[]): number[] {
    const columns = formatColumns.value
    if (!columns.length) return []
    return columns.map((column, columnIndex) => correctPickerIndex(column, value[columnIndex] === undefined ? 0 : value[columnIndex], columnIndex))
  }

  /** 获取选中项变化的列下标；无变化返回 -1。 */
  function getChangeColumnIndex(now: number[], origin: number[]): number {
    if (!now || !origin) return -1
    return now.findIndex((row, index) => row !== origin[index])
  }

  function getColumnIndex(columnIndex: number): number {
    const index = selectedIndex.value[columnIndex]
    return index === undefined ? -1 : index
  }

  function getColumnData(columnIndex: number): PickerOption[] {
    return formatColumns.value[columnIndex] || []
  }

  function getColumnsData(): PickerOption[][] {
    return clonePickerOptions(formatColumns.value)
  }

  /** 组件内部同步列数据（props 驱动）；树级联按当前值展开。 */
  function syncColumns(columns: PickerColumns, values: PickerValue[]) {
    prepareColumns(columns)
    selectWithValue(values)
  }

  /** 公开 resetColumns：保留仍然有效的当前选中，无法匹配时回退首个可用项。 */
  function resetColumns(columns: PickerColumns) {
    const values = selectedValues.value.slice()
    if (prepareColumns(columns)) {
      const resolution = resolveCascadeColumns(cascadeTree.value, values, options.getValueKey(), options.getChildrenKey())
      formatColumns.value = resolution.columns
      selectedIndex.value = resolution.index
      return
    }
    selectWithValue(values)
  }

  /** 级联 change 后重建后续列。 */
  function updateCascadeColumns(changedColumnIndex: number, currentSelectedIndex: number[]) {
    if (!cascadeTree.value.length) return
    const resolution = updateCascadeSelection(cascadeTree.value, changedColumnIndex, currentSelectedIndex, options.getChildrenKey())
    formatColumns.value = resolution.columns
    selectedIndex.value = resolution.index
  }

  return {
    formatColumns,
    selectedIndex,
    cascadeTree,
    selectedOptions,
    selectedValues,
    selectedLabels,
    prepareColumns,
    syncColumns,
    selectWithValue,
    correctSelected,
    getChangeColumnIndex,
    getColumnIndex,
    getColumnData,
    getColumnsData,
    resetColumns,
    updateCascadeColumns
  }
}
