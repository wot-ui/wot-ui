import type {
  WaterfallColumnBreakpoints,
  WaterfallColumnOption,
  WaterfallEntry,
  WaterfallEstimateHeight,
  WaterfallItem,
  WaterfallMode,
  WaterfallSection
} from './types'

/**
 * 在仅有宽/高比例时用于归一化高度计算的参考列宽（px）。
 */
const DEFAULT_REFERENCE_COLUMN_WIDTH = 180

/**
 * 判断 column 配置是否为响应式断点映射对象。
 */
export function isResponsiveColumnOption(column: WaterfallColumnOption): column is WaterfallColumnBreakpoints {
  return typeof column === 'object' && column !== null
}

/**
 * 将列数配置规范化为不小于 1 的整数，支持数字和响应式宽度断点映射。
 */
export function normalizeColumnCount(column: WaterfallColumnOption, containerWidth = 0): number {
  if (typeof column === 'number') {
    if (!Number.isFinite(column)) {
      return 2
    }
    return Math.max(1, Math.floor(column))
  }

  if (isResponsiveColumnOption(column)) {
    const entries = Object.entries(column)
      .map(([breakpoint, count]) => [Number(breakpoint), Number(count)] as const)
      .filter(([breakpoint, count]) => Number.isFinite(breakpoint) && breakpoint >= 0 && Number.isFinite(count) && count >= 1)
      .sort((a, b) => a[0] - b[0])

    const first = entries[0]
    if (!first) {
      return 2
    }

    const effectiveWidth = Number.isFinite(containerWidth) && containerWidth > 0 ? containerWidth : 0
    let matched = first[1]
    for (let i = 0; i < entries.length; i++) {
      const current = entries[i]
      if (!current) continue
      if (effectiveWidth >= current[0]) {
        matched = current[1]
      } else {
        break
      }
    }
    return Math.max(1, Math.floor(matched))
  }

  return 2
}

/**
 * 将 addTime / maxWait 规范化为非负有限数。
 */
export function normalizeAddTime(time: number): number {
  if (typeof time !== 'number' || !Number.isFinite(time) || time < 0) {
    return 0
  }
  return time
}

/**
 * 从间距属性中解析数值权重，用于预估高度累加时的行间距补偿。
 */
export function resolveNumericGap(gap: number | string): number {
  if (typeof gap === 'number' && Number.isFinite(gap)) {
    return Math.max(0, gap)
  }
  if (typeof gap === 'string') {
    const parsed = parseFloat(gap)
    if (Number.isFinite(parsed)) {
      return Math.max(0, parsed)
    }
  }
  return 0
}

/**
 * 为数据源数组构建带有稳定唯一 key 与通栏标记的内部条目列表。
 */
export function buildEntries(list: WaterfallItem[], idKey: string, spanKey = ''): WaterfallEntry[] {
  const seen = new Map<string, number>()
  return list.map((item, index) => {
    let baseKey = `__idx_${index}`
    if (idKey && item && typeof item === 'object' && idKey in item) {
      const raw = item[idKey]
      if ((typeof raw === 'string' && raw !== '') || (typeof raw === 'number' && Number.isFinite(raw))) {
        baseKey = `id:${String(raw)}`
      }
    }
    const count = seen.get(baseKey) ?? 0
    seen.set(baseKey, count + 1)
    const key = count === 0 ? baseKey : `${baseKey}#${count}`
    const isSpan = Boolean(spanKey && item && typeof item === 'object' && item[spanKey])
    return {
      key,
      item,
      index,
      isSpan,
      loadToken: ''
    }
  })
}

/**
 * 计算单项的预估高度权重（若无法估算则返回 null）。
 */
export function resolveEstimatedHeight(
  item: WaterfallItem,
  index: number,
  options: {
    estimateHeight?: WaterfallEstimateHeight
    heightKey?: string
    widthKey?: string
  }
): number | null {
  if (typeof options.estimateHeight === 'function') {
    const result = options.estimateHeight(item, index)
    if (typeof result === 'number' && Number.isFinite(result) && result >= 0) {
      return result
    }
  }

  const heightKey = options.heightKey
  if (heightKey && item && typeof item === 'object' && heightKey in item) {
    const rawHeight = Number(item[heightKey])
    if (Number.isFinite(rawHeight) && rawHeight >= 0) {
      const widthKey = options.widthKey
      if (widthKey && widthKey in item) {
        const rawWidth = Number(item[widthKey])
        if (Number.isFinite(rawWidth) && rawWidth > 0) {
          return (rawHeight / rawWidth) * DEFAULT_REFERENCE_COLUMN_WIDTH
        }
      }
      return rawHeight
    }
  }

  return null
}

export type WaterfallStrategy = 'estimate' | 'measure' | 'order'

/**
 * 根据模式配置与数据特征决定实际分栏策略。
 */
export function resolveLayoutStrategy(
  mode: WaterfallMode,
  list: WaterfallItem[],
  options: {
    estimateHeight?: WaterfallEstimateHeight
    heightKey?: string
    widthKey?: string
    spanKey?: string
  }
): WaterfallStrategy {
  if (mode === 'order') {
    return 'order'
  }
  if (mode === 'height') {
    return 'measure'
  }
  if (typeof options.estimateHeight === 'function') {
    return 'estimate'
  }
  if (options.heightKey && list.length > 0) {
    for (let i = 0; i < list.length; i++) {
      const current = list[i]
      if (!current) continue
      if (options.spanKey && current[options.spanKey]) {
        continue
      }
      if (resolveEstimatedHeight(current, i, options) !== null) {
        return 'estimate'
      }
    }
  }
  return 'measure'
}

/**
 * 找到当前高度最小且索引靠前的列。
 */
export function findShortestColumnIndex(heights: number[]): number {
  if (heights.length === 0) {
    return 0
  }
  let minIndex = 0
  let minHeight = heights[0] ?? 0
  for (let i = 1; i < heights.length; i++) {
    const height = heights[i] ?? 0
    if (height < minHeight) {
      minHeight = height
      minIndex = i
    }
  }
  return minIndex
}

export type DiffPlan =
  | { type: 'empty' }
  | { type: 'append'; existingUpdates: Map<string, WaterfallEntry>; appended: WaterfallEntry[] }
  | { type: 'subset'; existingUpdates: Map<string, WaterfallEntry>; removedKeys: Set<string> }
  | { type: 'reset'; entries: WaterfallEntry[] }

/**
 * 对比前后条目列表，生成最小变更计划。
 */
export function computeDiffPlan(prevKeys: string[], nextEntries: WaterfallEntry[]): DiffPlan {
  if (nextEntries.length === 0) {
    return { type: 'empty' }
  }

  if (prevKeys.length === 0) {
    return { type: 'reset', entries: nextEntries }
  }

  if (nextEntries.length >= prevKeys.length) {
    let isPrefixMatch = true
    for (let i = 0; i < prevKeys.length; i++) {
      if (nextEntries[i]?.key !== prevKeys[i]) {
        isPrefixMatch = false
        break
      }
    }
    if (isPrefixMatch) {
      const existingUpdates = new Map<string, WaterfallEntry>()
      for (let i = 0; i < prevKeys.length; i++) {
        const entry = nextEntries[i]
        if (entry) existingUpdates.set(entry.key, entry)
      }
      return {
        type: 'append',
        existingUpdates,
        appended: nextEntries.slice(prevKeys.length)
      }
    }
  }

  let prevCursor = 0
  let isOrderedSubsequence = true
  for (let i = 0; i < nextEntries.length; i++) {
    const targetKey = nextEntries[i]?.key
    while (prevCursor < prevKeys.length && prevKeys[prevCursor] !== targetKey) {
      prevCursor++
    }
    if (prevCursor >= prevKeys.length) {
      isOrderedSubsequence = false
      break
    }
    prevCursor++
  }

  if (isOrderedSubsequence) {
    const existingUpdates = new Map<string, WaterfallEntry>()
    const nextKeySet = new Set<string>()
    for (let i = 0; i < nextEntries.length; i++) {
      const entry = nextEntries[i]
      if (!entry) continue
      existingUpdates.set(entry.key, entry)
      nextKeySet.add(entry.key)
    }
    const removedKeys = new Set<string>()
    for (let i = 0; i < prevKeys.length; i++) {
      const key = prevKeys[i]
      if (key !== undefined && !nextKeySet.has(key)) {
        removedKeys.add(key)
      }
    }
    return {
      type: 'subset',
      existingUpdates,
      removedKeys
    }
  }

  return { type: 'reset', entries: nextEntries }
}

/**
 * 创建指定列数的空列集合。
 */
export function createEmptyColumns(columnCount: number): WaterfallEntry[][] {
  return Array.from({ length: columnCount }, () => [])
}

/**
 * 创建初始空多列分段。
 */
export function createMasonrySection(columnCount: number, seq = 0): WaterfallSection {
  return {
    type: 'masonry',
    key: `masonry-${seq}`,
    columns: createEmptyColumns(columnCount)
  }
}

/**
 * 判断格式化后的间距字符串是否等价于 0（用于省略无意义的 0px 内联 margin）。
 */
export function isZeroGapValue(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) {
    return true
  }
  return /^0(?:\.0+)?(?:[a-z%]+)?$/i.test(trimmed)
}

/**
 * 清理空的多列分段并合并相邻的多列分段，避免删除通栏项或某分段清空后出现横向断层或多余间距。
 */
export function normalizeSections(sections: WaterfallSection[], columnCount: number): WaterfallSection[] {
  const normalized: WaterfallSection[] = []

  for (let s = 0; s < sections.length; s++) {
    const section = sections[s]
    if (!section) continue
    if (section.type === 'span') {
      if (section.entry) {
        normalized.push(section)
      }
      continue
    }

    const hasItems = section.columns.some((col) => col.length > 0)
    if (!hasItems) {
      continue
    }

    const prev = normalized[normalized.length - 1]
    if (prev && prev.type === 'masonry') {
      const mergedColumns: WaterfallEntry[][] = Array.from({ length: columnCount }, (_, colIndex) => [
        ...(prev.columns[colIndex] ?? []),
        ...(section.columns[colIndex] ?? [])
      ])
      normalized[normalized.length - 1] = {
        ...prev,
        columns: mergedColumns
      }
    } else {
      normalized.push(section)
    }
  }

  return normalized
}

/**
 * 从分段集合中汇总所有非通栏项的列数据及总条目数。
 */
export function collectPayloadFromSections(sections: WaterfallSection[], columnCount: number): { columns: WaterfallItem[][]; total: number } {
  const columns: WaterfallItem[][] = Array.from({ length: columnCount }, () => [])
  let total = 0
  for (let s = 0; s < sections.length; s++) {
    const section = sections[s]
    if (!section) continue
    if (section.type === 'span') {
      if (section.entry) {
        total++
      }
      continue
    }
    for (let c = 0; c < columnCount; c++) {
      const col = section.columns[c] ?? []
      const targetCol = columns[c]
      if (!targetCol) continue
      for (let i = 0; i < col.length; i++) {
        const entry = col[i]
        if (!entry) continue
        targetCol.push(entry.item)
        total++
      }
    }
  }
  return { columns, total }
}
