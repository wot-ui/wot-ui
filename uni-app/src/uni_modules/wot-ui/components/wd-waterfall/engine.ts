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
 * 在仅有宽/高比例时用于归一化高度计算的参考列宽（px）
 */
const DEFAULT_REFERENCE_COLUMN_WIDTH = 180

/**
 * 判断 column 配置是否为响应式断点映射对象
 * @param {WaterfallColumnOption} column 列数配置
 * @returns {boolean} 是否为断点对象
 */
export function isResponsiveColumnOption(column: WaterfallColumnOption): column is WaterfallColumnBreakpoints {
  return typeof column === 'object' && column !== null
}

/**
 * 将列数配置规范化为不小于 1 的整数，支持数字和响应式宽度断点映射
 * @param {WaterfallColumnOption} column 传入列数或断点对象
 * @param {number} containerWidth 当前容器宽度（px）
 * @returns {number} 合法列数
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

    if (entries.length === 0) {
      return 2
    }

    const effectiveWidth = Number.isFinite(containerWidth) && containerWidth > 0 ? containerWidth : 0
    let matched = entries[0][1]
    for (let i = 0; i < entries.length; i++) {
      if (effectiveWidth >= entries[i][0]) {
        matched = entries[i][1]
      } else {
        break
      }
    }
    return Math.max(1, Math.floor(matched))
  }

  return 2
}

/**
 * 将 addTime / maxWait 规范化为非负有限数
 * @param {number} time 传入时间（ms）
 * @returns {number} 合法毫秒数
 */
export function normalizeAddTime(time: number): number {
  if (typeof time !== 'number' || !Number.isFinite(time) || time < 0) {
    return 0
  }
  return time
}

/**
 * 从间距属性中解析数值权重，用于预估高度累加时的行间距补偿
 * @param {number | string} gap 间距值
 * @returns {number} 数值权重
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
 * 为数据源数组构建带有稳定唯一 key 与通栏标记的内部条目列表
 * @param {WaterfallItem[]} list 原始数据源
 * @param {string} idKey 唯一标识字段名
 * @param {string} spanKey 通栏跨列标识字段名
 * @returns {WaterfallEntry[]} 内部条目列表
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
 * 计算单项的预估高度权重（若无法估算则返回 null）
 * @param {WaterfallItem} item 数据项
 * @param {number} index 在原始数组中的索引
 * @param {object} options 高度估算选项
 * @returns {number | null} 预估高度或 null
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
 * 根据模式配置与数据特征决定实际分栏策略
 * @param {WaterfallMode} mode 模式
 * @param {WaterfallItem[]} list 数据源
 * @param {object} options 高度估算选项
 * @returns {WaterfallStrategy} 实际执行策略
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
      const item = list[i]
      if (options.spanKey && item && item[options.spanKey]) {
        continue
      }
      if (resolveEstimatedHeight(item, i, options) !== null) {
        return 'estimate'
      }
    }
  }
  return 'measure'
}

/**
 * 找到当前高度最小且索引靠前的列
 * @param {number[]} heights 各列高度
 * @returns {number} 最短列索引
 */
export function findShortestColumnIndex(heights: number[]): number {
  if (heights.length === 0) {
    return 0
  }
  let minIndex = 0
  let minHeight = heights[0]
  for (let i = 1; i < heights.length; i++) {
    if (heights[i] < minHeight) {
      minHeight = heights[i]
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
 * 对比前后条目列表，生成最小变更计划（避免无谓重排与闪烁）
 * @param {string[]} prevKeys 上一次已纳管的条目 key 列表
 * @param {WaterfallEntry[]} nextEntries 本次新生成的条目列表
 * @returns {DiffPlan} 变更计划
 */
export function computeDiffPlan(prevKeys: string[], nextEntries: WaterfallEntry[]): DiffPlan {
  if (nextEntries.length === 0) {
    return { type: 'empty' }
  }

  if (prevKeys.length === 0) {
    return { type: 'reset', entries: nextEntries }
  }

  // 检查是否为纯尾部增量追加（前缀完全一致）
  if (nextEntries.length >= prevKeys.length) {
    let isPrefixMatch = true
    for (let i = 0; i < prevKeys.length; i++) {
      if (nextEntries[i].key !== prevKeys[i]) {
        isPrefixMatch = false
        break
      }
    }
    if (isPrefixMatch) {
      const existingUpdates = new Map<string, WaterfallEntry>()
      for (let i = 0; i < prevKeys.length; i++) {
        existingUpdates.set(nextEntries[i].key, nextEntries[i])
      }
      return {
        type: 'append',
        existingUpdates,
        appended: nextEntries.slice(prevKeys.length)
      }
    }
  }

  // 检查是否为保序子集（仅发生原地更新或部分删除）
  let prevCursor = 0
  let isOrderedSubsequence = true
  for (let i = 0; i < nextEntries.length; i++) {
    const targetKey = nextEntries[i].key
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
      existingUpdates.set(entry.key, entry)
      nextKeySet.add(entry.key)
    }
    const removedKeys = new Set<string>()
    for (let i = 0; i < prevKeys.length; i++) {
      if (!nextKeySet.has(prevKeys[i])) {
        removedKeys.add(prevKeys[i])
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
 * 创建指定列数的空列集合
 * @param {number} columnCount 列数
 * @returns {WaterfallEntry[][]} 空列数组
 */
export function createEmptyColumns(columnCount: number): WaterfallEntry[][] {
  return Array.from({ length: columnCount }, () => [])
}

/**
 * 创建初始空多列分段
 * @param {number} columnCount 列数
 * @param {number} seq 分段序号
 * @returns {WaterfallSection} 空多列分段
 */
export function createMasonrySection(columnCount: number, seq = 0): WaterfallSection {
  return {
    type: 'masonry',
    key: `masonry-${seq}`,
    columns: createEmptyColumns(columnCount)
  }
}

/**
 * 判断格式化后的间距字符串是否等价于 0（用于省略无意义的 0px 内联 margin）
 * @param {string} value 格式化后的 CSS 长度字符串
 * @returns {boolean} 是否为零值间距
 */
export function isZeroGapValue(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) {
    return true
  }
  return /^0(?:\.0+)?(?:[a-z%]+)?$/i.test(trimmed)
}

/**
 * 清理空的多列分段并合并相邻的多列分段，避免删除通栏项或某分段清空后出现横向断层或多余间距
 * @param {WaterfallSection[]} sections 分段列表
 * @param {number} columnCount 当前列数
 * @returns {WaterfallSection[]} 归一化后的分段列表
 */
export function normalizeSections(sections: WaterfallSection[], columnCount: number): WaterfallSection[] {
  const normalized: WaterfallSection[] = []

  for (let s = 0; s < sections.length; s++) {
    const section = sections[s]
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
 * 从分段集合中汇总所有非通栏项的列数据及总条目数
 * @param {WaterfallSection[]} sections 分段列表
 * @param {number} columnCount 当前列数
 * @returns {{ columns: WaterfallItem[][], total: number }} 汇总结果
 */
export function collectPayloadFromSections(sections: WaterfallSection[], columnCount: number): { columns: WaterfallItem[][]; total: number } {
  const columns: WaterfallItem[][] = Array.from({ length: columnCount }, () => [])
  let total = 0
  for (let s = 0; s < sections.length; s++) {
    const section = sections[s]
    if (section.type === 'span') {
      if (section.entry) {
        total++
      }
      continue
    }
    for (let c = 0; c < columnCount; c++) {
      const col = section.columns[c] ?? []
      for (let i = 0; i < col.length; i++) {
        columns[c].push(col[i].item)
        total++
      }
    }
  }
  return { columns, total }
}
