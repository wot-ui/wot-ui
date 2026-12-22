import type {
  VirtualListItemKey,
  VirtualListItemType,
  VirtualListKey,
  VirtualListRenderSlot,
  VirtualListScrollAlign,
  VirtualListVisibleRange
} from './types'

/** 默认单项高度（px） */
export const DEFAULT_ITEM_HEIGHT = 44

/** 默认上下缓冲项数 */
export const DEFAULT_BUFFER = 5

/** 默认视口高度兜底值（px） */
export const DEFAULT_VIEWPORT_HEIGHT = 400

/** 虚拟窗口完整计算结果 */
export interface VirtualWindowState extends VirtualListVisibleRange {
  /** 内容区总高度（px） */
  totalHeight: number
  /** 最大合法滚动偏移量（px） */
  maxScrollTop: number
  /** 夹紧后的当前滚动偏移量（px） */
  clampedScrollTop: number
  /** 小程序循环缓冲区的稳定槽位总数 */
  slotCount: number
}

/** 将 rpx 换算为 px */
function rpxToPx(value: number, windowWidth: number): number {
  const base = Number.isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 375
  return (value * base) / 750
}

/**
 * 解析固定像素长度（支持 number、数字字符串、px、rpx）。
 * 百分比、vh、auto 等依赖布局测量的值返回 null。
 */
export function parseLengthPx(value: string | number | undefined | null, windowWidth = 375): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : null
  }
  if (typeof value !== 'string') return null
  const input = value.trim()
  if (!input) return null
  const pxMatch = /^(\d+(?:\.\d+)?)px$/i.exec(input)
  if (pxMatch) return Number(pxMatch[1])
  const rpxMatch = /^(\d+(?:\.\d+)?)rpx$/i.exec(input)
  if (rpxMatch) return rpxToPx(Number(rpxMatch[1]), windowWidth)
  if (/^\d+(?:\.\d+)?$/.test(input)) {
    const num = Number(input)
    return Number.isFinite(num) && num >= 0 ? num : null
  }
  return null
}

/**
 * 解析固定单项高度（必须为有限正数，非法值回退默认 44px）。
 */
export function resolveItemHeight(value: string | number | undefined | null, windowWidth = 375): number {
  const parsed = parseLengthPx(value, windowWidth)
  return parsed !== null && parsed > 0 ? parsed : DEFAULT_ITEM_HEIGHT
}

/**
 * 解析缓冲区大小：小数向下取整、负数归零、非有限值回退默认 5；支持设为 0。
 */
export function resolveBuffer(value: string | number | undefined | null, total: number): number {
  const safeTotal = Math.max(0, Math.floor(Number(total) || 0))
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN
  if (!Number.isFinite(parsed)) {
    return Math.min(DEFAULT_BUFFER, safeTotal)
  }
  return Math.max(0, Math.min(Math.floor(parsed), safeTotal))
}

/**
 * 解析列表项稳定业务键；未提供或解析结果为 null/undefined 时回退为索引。
 * 保留数字 0 与空字符串以外的有效键值；若为数字 0 则原样返回 0。
 */
export function resolveItemKey(item: unknown, index: number, itemKey?: VirtualListItemKey): VirtualListKey {
  if (typeof itemKey === 'function') {
    const resolved = itemKey(item, index)
    if (typeof resolved === 'number' && Number.isFinite(resolved)) return resolved
    if (typeof resolved === 'string' && resolved.length > 0) return resolved
    return index
  }
  if (typeof itemKey === 'string' && itemKey.length > 0 && item !== null && typeof item === 'object') {
    const resolved = (item as Record<string, unknown>)[itemKey]
    if (typeof resolved === 'number' && Number.isFinite(resolved)) return resolved
    if (typeof resolved === 'string' && resolved.length > 0) return resolved
  }
  return index
}

/**
 * 解析列表项复用类型标识。
 */
export function resolveItemType(item: unknown, index: number, itemType?: VirtualListItemType): number | string {
  if (typeof itemType === 'function') {
    const resolved = itemType(item, index)
    return typeof resolved === 'number' || typeof resolved === 'string' ? resolved : 0
  }
  if (typeof itemType === 'number' || typeof itemType === 'string') {
    return itemType
  }
  return 0
}

/**
 * 将滚动偏移量夹紧到合法内容范围 `[0, maxScrollTop]`。
 */
export function clampScrollTop(scrollTop: number, totalHeight: number, viewportHeight: number): number {
  const safeTotalHeight = Number.isFinite(totalHeight) && totalHeight > 0 ? totalHeight : 0
  const safeViewport = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 0
  const maxScrollTop = Math.max(0, safeTotalHeight - safeViewport)
  if (!Number.isFinite(scrollTop) || scrollTop <= 0) return 0
  return Math.min(scrollTop, maxScrollTop)
}

/**
 * 计算固定高度虚拟列表的当前可视范围、缓冲窗口与循环槽位容量。
 */
export function computeVirtualWindow(input: {
  total: number
  scrollTop: number
  viewportHeight: number
  itemHeight: number
  buffer: number
}): VirtualWindowState {
  const total = Math.max(0, Math.floor(Number(input.total) || 0))
  if (total === 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      visibleStartIndex: 0,
      visibleEndIndex: -1,
      total: 0,
      renderedCount: 0,
      totalHeight: 0,
      maxScrollTop: 0,
      clampedScrollTop: 0,
      slotCount: 0
    }
  }

  const itemHeight = Number.isFinite(input.itemHeight) && input.itemHeight > 0 ? input.itemHeight : DEFAULT_ITEM_HEIGHT
  const viewportHeight = Number.isFinite(input.viewportHeight) && input.viewportHeight > 0 ? input.viewportHeight : DEFAULT_VIEWPORT_HEIGHT
  const buffer = resolveBuffer(input.buffer, total)
  const totalHeight = total * itemHeight
  const maxScrollTop = Math.max(0, totalHeight - viewportHeight)
  const clampedScrollTop = clampScrollTop(input.scrollTop, totalHeight, viewportHeight)

  const visibleStartIndex = Math.min(total - 1, Math.max(0, Math.floor(clampedScrollTop / itemHeight)))
  const visibleEndIndex = Math.min(total - 1, Math.max(visibleStartIndex, Math.ceil((clampedScrollTop + viewportHeight) / itemHeight) - 1))

  const startIndex = Math.max(0, visibleStartIndex - buffer)
  const endIndex = Math.min(total - 1, visibleEndIndex + buffer)
  const renderedCount = endIndex - startIndex + 1

  // 保证任意滚动位置下 renderedCount <= slotCount，使 index % slotCount 永不发生槽位冲突
  const slotCount = Math.min(total, Math.ceil(viewportHeight / itemHeight) + buffer * 2 + 2)

  return {
    startIndex,
    endIndex,
    visibleStartIndex,
    visibleEndIndex,
    total,
    renderedCount,
    totalHeight,
    maxScrollTop,
    clampedScrollTop,
    slotCount
  }
}

/**
 * 计算 scrollToIndex 对应的精确目标滚动偏移量（px）。
 */
export function computeScrollTargetForIndex(input: {
  index: number
  total: number
  itemHeight: number
  viewportHeight: number
  currentScrollTop?: number
  align?: VirtualListScrollAlign
}): number {
  const total = Math.max(0, Math.floor(Number(input.total) || 0))
  if (total === 0) return 0

  const itemHeight = Number.isFinite(input.itemHeight) && input.itemHeight > 0 ? input.itemHeight : DEFAULT_ITEM_HEIGHT
  const viewportHeight = Number.isFinite(input.viewportHeight) && input.viewportHeight > 0 ? input.viewportHeight : DEFAULT_VIEWPORT_HEIGHT
  const totalHeight = total * itemHeight
  const rawIndex = Number.isFinite(input.index) ? Math.floor(input.index) : 0
  const targetIndex = Math.min(total - 1, Math.max(0, rawIndex))

  const itemTop = targetIndex * itemHeight
  const itemBottom = itemTop + itemHeight
  const align = input.align ?? 'start'
  const current = clampScrollTop(input.currentScrollTop ?? 0, totalHeight, viewportHeight)

  let target = itemTop
  if (align === 'center') {
    target = itemTop - (viewportHeight - itemHeight) / 2
  } else if (align === 'end') {
    target = itemBottom - viewportHeight
  } else if (align === 'nearest') {
    if (itemTop < current) {
      target = itemTop
    } else if (itemBottom > current + viewportHeight) {
      target = itemBottom - viewportHeight
    } else {
      target = current
    }
  }

  return clampScrollTop(target, totalHeight, viewportHeight)
}

/**
 * 构建当前窗口内待渲染的列表项配置。
 */
export function buildVisibleItems<T>(
  data: readonly T[],
  startIndex: number,
  endIndex: number,
  itemHeight: number,
  itemKey?: VirtualListItemKey
): VirtualListRenderSlot<T>[] {
  const total = data.length
  if (total === 0 || endIndex < startIndex || startIndex >= total) return []

  const clampedStart = Math.max(0, startIndex)
  const clampedEnd = Math.min(total - 1, endIndex)
  const result: VirtualListRenderSlot<T>[] = []

  for (let index = clampedStart; index <= clampedEnd; index++) {
    const item = data[index]
    const resolvedKey = resolveItemKey(item, index, itemKey)
    result.push({
      key: resolvedKey,
      renderKey: resolvedKey,
      index,
      item,
      offset: index * itemHeight,
      active: true
    })
  }

  return result
}

/**
 * 构建固定容量的循环缓冲槽位数组（供微信小程序稳定作用域插槽下标，避免滚动平移与重排时同名插槽冲突被丢弃）。
 */
export function buildCircularSlots<T>(visibleItems: readonly VirtualListRenderSlot<T>[], slotCount: number): VirtualListRenderSlot<T>[] {
  if (slotCount <= 0 || visibleItems.length === 0) return []

  const slots: VirtualListRenderSlot<T>[] = Array.from({ length: slotCount }, (_, slotIndex) => ({
    key: `__wd_vl_placeholder_${slotIndex}`,
    renderKey: slotIndex,
    index: -1,
    item: undefined,
    offset: 0,
    active: false
  }))

  for (let i = 0; i < visibleItems.length; i++) {
    const entry = visibleItems[i]
    if (!entry) continue
    const slotIndex = entry.index % slotCount
    slots[slotIndex] = {
      ...entry,
      renderKey: slotIndex
    }
  }

  return slots
}
