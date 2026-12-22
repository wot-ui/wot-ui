import type { SortableEntry, SortableItem, SortableItemKey } from './types'

export const DEFAULT_SORTABLE_ITEM_HEIGHT = 56
export const DEFAULT_SORTABLE_LONGPRESS_DELAY = 300
export const DEFAULT_SORTABLE_ANIMATION_DURATION = 200

export interface SortableSnapshot {
  keys: string[]
  rawKeys: Array<string | number>
  items: unknown[]
}

/**
 * 规范化固定项高度（仅接受有限正数，异常值回退默认值）
 */
export function normalizeSortableItemHeight(value: unknown, fallback = DEFAULT_SORTABLE_ITEM_HEIGHT): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

/**
 * 规范化项间距（仅接受有限非负数）
 */
export function normalizeSortableGap(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

/**
 * 规范化时间参数（延迟 / 动画时长，仅接受有限非负数）
 */
export function normalizeSortableDuration(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback
}

/**
 * 计算单槽步长（项高 + 间距）
 */
export function resolveSortableStep(itemHeight: number, gap = 0): number {
  return normalizeSortableItemHeight(itemHeight) + normalizeSortableGap(gap)
}

/**
 * 计算纵向容器总高度（px）
 */
export function resolveSortableContainerHeight(count: number, itemHeight: number, gap = 0): number {
  if (!Number.isFinite(count) || count <= 0) return 0
  const safeCount = Math.floor(count)
  const height = normalizeSortableItemHeight(itemHeight)
  const safeGap = normalizeSortableGap(gap)
  return safeCount * height + Math.max(0, safeCount - 1) * safeGap
}

/**
 * 从单个数据项中解析原始稳定 key
 */
export function resolveSortableRawKey<T extends SortableItem>(item: T, index: number, itemKey: SortableItemKey<T>): string | number {
  let candidate: unknown
  if (typeof itemKey === 'function') {
    try {
      candidate = itemKey(item, index)
    } catch {
      candidate = undefined
    }
  } else if (typeof itemKey === 'string' && itemKey.length > 0 && item && typeof item === 'object') {
    candidate = item[itemKey]
  }

  if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate
  if (typeof candidate === 'string' && candidate.length > 0) return candidate
  return `__sortable_index_${index}`
}

/**
 * 为整个列表解析稳定且去重的条目，避免重复 key 导致渲染错乱
 */
export function resolveSortableEntries<T extends SortableItem>(
  list: readonly T[] | null | undefined,
  itemKey: SortableItemKey<T>
): SortableEntry<T>[] {
  if (!Array.isArray(list) || list.length === 0) return []
  const seen = new Map<string, number>()
  const entries: SortableEntry<T>[] = []

  for (let index = 0; index < list.length; index++) {
    const item = list[index]
    const rawKey = resolveSortableRawKey(item, index, itemKey)
    const typedBase = JSON.stringify([typeof rawKey, String(rawKey)])
    const count = seen.get(typedBase) ?? 0
    seen.set(typedBase, count + 1)
    const renderKey = JSON.stringify([typeof rawKey, String(rawKey), count])
    entries.push({
      item,
      index,
      rawKey,
      renderKey
    })
  }

  return entries
}

/**
 * 生成当前列表的身份快照，用于识别拖拽期间的外部数据变更
 */
export function createSortableSnapshot<T extends SortableItem>(entries: readonly SortableEntry<T>[]): SortableSnapshot {
  return {
    keys: entries.map((entry) => entry.renderKey),
    rawKeys: entries.map((entry) => entry.rawKey),
    items: entries.map((entry) => entry.item)
  }
}

/**
 * 判断列表相对拖拽开始时的快照是否发生外部变更
 */
export function isSortableSnapshotChanged<T extends SortableItem>(snapshot: SortableSnapshot | null, entries: readonly SortableEntry<T>[]): boolean {
  if (!snapshot) return false
  if (snapshot.keys.length !== entries.length) return true
  for (let i = 0; i < entries.length; i++) {
    if (snapshot.keys[i] !== entries[i].renderKey || snapshot.items[i] !== entries[i].item) {
      return true
    }
  }
  return false
}

/**
 * 将拖拽中的纵向偏移限制在容器合法边界内 [0, (count - 1) * step]
 */
export function clampSortableDragY(startIndex: number, deltaY: number, count: number, itemHeight: number, gap = 0): number {
  if (!Number.isFinite(count) || count <= 1) return 0
  const safeCount = Math.floor(count)
  const step = resolveSortableStep(itemHeight, gap)
  const clampedStart = Math.min(safeCount - 1, Math.max(0, Math.floor(startIndex)))
  const safeDelta = Number.isFinite(deltaY) ? deltaY : 0
  const maxY = (safeCount - 1) * step
  const rawY = clampedStart * step + safeDelta
  return Math.min(maxY, Math.max(0, rawY))
}

/**
 * 根据当前拖拽位置计算目标落位下标（支持快速拖动跨多槽一次命中）
 */
export function resolveSortableTargetIndex(dragY: number, count: number, itemHeight: number, gap = 0): number {
  if (!Number.isFinite(count) || count <= 1) return 0
  const safeCount = Math.floor(count)
  const step = resolveSortableStep(itemHeight, gap)
  const safeY = Number.isFinite(dragY) ? dragY : 0
  const raw = Math.round(safeY / step)
  return Math.min(safeCount - 1, Math.max(0, raw))
}

/**
 * 计算拖拽过程中任意原始下标项的视觉槽位下标（无累计状态漂移）
 */
export function resolveSortableVisualIndex(index: number, activeIndex: number, targetIndex: number): number {
  if (activeIndex < 0 || targetIndex < 0 || activeIndex === targetIndex) return index
  if (index === activeIndex) return targetIndex
  if (activeIndex < targetIndex) {
    return index > activeIndex && index <= targetIndex ? index - 1 : index
  }
  return index >= targetIndex && index < activeIndex ? index + 1 : index
}

/**
 * 计算每个列表项当前的 translateY 像素位置
 */
export function resolveSortableItemY(index: number, activeIndex: number, targetIndex: number, dragY: number, itemHeight: number, gap = 0): number {
  if (activeIndex >= 0 && index === activeIndex) return dragY
  const step = resolveSortableStep(itemHeight, gap)
  const visualIndex = resolveSortableVisualIndex(index, activeIndex, targetIndex)
  return visualIndex * step
}

/**
 * 纯函数不可变重排：始终返回新数组，绝不原地修改原数组
 */
export function reorderSortableList<T>(list: readonly T[], oldIndex: number, newIndex: number): T[] {
  if (!Array.isArray(list)) return []
  const next = list.slice()
  const length = next.length
  if (length <= 1) return next
  if (!Number.isInteger(oldIndex) || !Number.isInteger(newIndex)) return next
  if (oldIndex < 0 || oldIndex >= length || newIndex < 0 || newIndex >= length) return next
  if (oldIndex === newIndex) return next

  const [moved] = next.splice(oldIndex, 1)
  next.splice(newIndex, 0, moved)
  return next
}

/**
 * 读取列表项默认展示文案（未提供 #item 插槽时的兜底文本）
 */
export function resolveSortableItemLabel(item: SortableItem, rawKey: string | number): string {
  if (item && typeof item === 'object') {
    const candidate = item.label ?? item.title ?? item.name ?? item.text
    if (typeof candidate === 'string' && candidate.length > 0) return candidate
    if (typeof candidate === 'number' && Number.isFinite(candidate)) return String(candidate)
  }
  return String(rawKey)
}
