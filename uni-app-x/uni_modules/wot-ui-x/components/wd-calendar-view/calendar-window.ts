import { computed, onScopeDispose, shallowRef, watch, type ComputedRef } from 'vue'

export interface CalendarWindowItem {
  date: number
  height: number
}
export interface CalendarWindowRange {
  start: number
  end: number
}
export interface CalendarWindowGeometry {
  titleHeight: number
  bodyPaddingTop: number
  rowStride: number
  firstDayOfWeek?: number
}

/** 只保存逐月/逐年的高度元数据，不持有日期格。 */
export function buildOffsets(items: CalendarWindowItem[]): number[] {
  const offsets = [0]
  for (const item of items) offsets.push(offsets[offsets.length - 1] + item.height)
  return offsets
}

/** 精确落在边界时属于下一个条目。 */
export function findCalendarIndex(offsets: number[], top: number): number {
  let low = 0
  let high = offsets.length - 1
  while (low < high) {
    const middle = Math.floor((low + high + 1) / 2)
    if (offsets[middle] <= top) low = middle
    else high = middle - 1
  }
  return Math.max(0, Math.min(low, offsets.length - 2))
}

export function resolveCalendarWindow(offsets: number[], top: number, height: number): CalendarWindowRange {
  const count = offsets.length - 1
  if (count === 0) return { start: 0, end: 0 }
  const start = findCalendarIndex(offsets, top)
  let end = findCalendarIndex(offsets, top + height)
  if (end > start && offsets[end] === top + height) end--
  return { start: Math.max(0, start - 2), end: Math.min(count, end + 3) }
}

/** 远跳只保留两端实际可见项；放不进两端共同预算时保持单窗口路径。 */
export function resolveCalendarTransition(offsets: number[], from: number, to: number, height: number): number[] | null {
  const count = offsets.length - 1
  if (count <= 0 || height <= 0 || !Number.isFinite(height)) return null
  const limit = Math.max(0, offsets[count] - height)
  const visible = (top: number) => {
    const position = Math.max(0, Math.min(Number.isFinite(top) ? top : 0, limit))
    const start = findCalendarIndex(offsets, position)
    let end = findCalendarIndex(offsets, position + height)
    if (end > start && offsets[end] === position + height) end--
    return Array.from({ length: end - start + 1 }, (_, index) => start + index)
  }
  const source = visible(from)
  const target = visible(to)
  const indices = [...new Set([...source, ...target])].sort((a, b) => a - b)
  return indices.length <= Math.min(source.length, target.length) + 4 ? indices : null
}

/** 事件只在窗口边界变化时更新响应式范围，不把手势偏移回写滚动属性。 */
export function useCalendarWindow(
  items: ComputedRef<CalendarWindowItem[]>,
  enabled: ComputedRef<boolean>,
  viewport: ComputedRef<number>,
  geometry: ComputedRef<CalendarWindowGeometry>,
  relocate: (top: number) => void,
  native = false
) {
  const offsets = computed(() => buildOffsets(items.value))
  const valid = computed(() => viewport.value > 0 && items.value.every((item) => Number.isFinite(item.height) && item.height > 0))
  const windowed = computed(() => enabled.value && valid.value)
  const range = shallowRef<CalendarWindowRange>({ start: 0, end: 0 })
  let actualTop = 0
  const transitionIndices = shallowRef<number[] | null>(null)
  let transitionTarget = 0
  let transitionArrived = false
  let transitionVersion = 0
  let frameId: number | undefined
  function cancelTransition() {
    transitionVersion++
    if (frameId !== undefined) cancelAnimationFrame(frameId)
    frameId = undefined
    transitionIndices.value = null
    transitionArrived = false
  }
  const clamp = (top: number) => Math.max(0, Math.min(top, Math.max(0, offsets.value[offsets.value.length - 1] - viewport.value)))
  function prepare(top: number, from: number) {
    cancelTransition()
    const target = clamp(Number.isFinite(top) ? top : 0)
    const source = clamp(Number.isFinite(from) ? from : 0)
    if (!native || !windowed.value || Math.abs(target - source) <= viewport.value) return false
    const indices = resolveCalendarTransition(offsets.value, source, target, viewport.value)
    if (indices === null) return false
    transitionTarget = Number.isFinite(top) ? Math.max(0, top) : 0
    transitionIndices.value = indices
    return true
  }
  function update(top: number) {
    actualTop = clamp(Number.isFinite(top) ? top : 0)
    const next = resolveCalendarWindow(offsets.value, actualTop, Math.max(0, viewport.value))
    if (next.start !== range.value.start || next.end !== range.value.end) range.value = next
    return findCalendarIndex(offsets.value, actualTop)
  }
  const start = computed(() => (windowed.value ? range.value.start : 0))
  const end = computed(() => (windowed.value ? range.value.end : items.value.length))
  const visibleItems = computed(() => items.value.slice(start.value, end.value))
  const topSpace = computed(() => (windowed.value ? offsets.value[start.value] : 0))
  const bottomSpace = computed(() => (windowed.value ? offsets.value[offsets.value.length - 1] - offsets.value[end.value] : 0))
  const transitioning = computed(() => windowed.value && transitionIndices.value !== null)
  const totalHeight = computed(() => offsets.value[offsets.value.length - 1])
  const renderedItems = computed(() => {
    const indices = transitioning.value
      ? transitionIndices.value!
      : Array.from({ length: end.value - start.value }, (_, index) => start.value + index)
    return indices.filter((index) => index < items.value.length).map((index) => ({ ...items.value[index], index, top: offsets.value[index] }))
  })

  /** 原生实际到达目标后，保留两个呈现机会再释放旧区域；不用固定延时猜测完成。 */
  function observe(top: number, nativeMaximum?: number) {
    const index = update(top)
    const maximum = nativeMaximum !== undefined && Number.isFinite(nativeMaximum) ? Math.max(0, nativeMaximum) : clamp(transitionTarget)
    const observed = nativeMaximum !== undefined && Number.isFinite(nativeMaximum) ? top : actualTop
    transitionArrived = Math.abs(observed - Math.min(transitionTarget, maximum)) < 1
    if (transitioning.value && transitionArrived && frameId === undefined) {
      const version = transitionVersion
      frameId = requestAnimationFrame(() => {
        if (version !== transitionVersion) return
        frameId = requestAnimationFrame(() => {
          if (version !== transitionVersion) return
          frameId = undefined
          if (transitionArrived) cancelTransition()
        })
      })
    }
    return index
  }

  watch([items, viewport, geometry], ([next, , metrics], [previous, , oldMetrics]) => {
    cancelTransition()
    const previousOffsets = buildOffsets(previous)
    const previousIndex = findCalendarIndex(previousOffsets, actualTop)
    const anchor = previous[previousIndex]
    let index = anchor ? next.findIndex((item) => item.date === anchor.date) : 0
    let within = actualTop - (previousOffsets[previousIndex] || 0)
    if (index < 0) {
      index = anchor && next.length && anchor.date > next[next.length - 1].date ? next.length - 1 : 0
      within = 0
    } else if (oldMetrics.rowStride > 0 && metrics.rowStride > 0) {
      const oldHeader = (previousIndex > 0 ? oldMetrics.titleHeight : 0) + oldMetrics.bodyPaddingTop
      const header = (index > 0 ? metrics.titleHeight : 0) + metrics.bodyPaddingTop
      // 记录日期所在行和行内比例；主题放大后同一日期仍位于视口顶部。
      if (within >= oldHeader) {
        let row = (within - oldHeader) / oldMetrics.rowStride
        if (
          anchor &&
          metrics.firstDayOfWeek !== undefined &&
          oldMetrics.firstDayOfWeek !== undefined &&
          metrics.firstDayOfWeek !== oldMetrics.firstDayOfWeek
        ) {
          const weekday = new Date(anchor.date).getDay()
          const oldOffset = (7 + weekday - (oldMetrics.firstDayOfWeek % 7)) % 7
          const offset = (7 + weekday - (metrics.firstDayOfWeek % 7)) % 7
          const day = Math.max(1, Math.floor(row) * 7 - oldOffset + 1)
          row = Math.floor((offset + day - 1) / 7) + (row % 1)
        }
        within = header + row * metrics.rowStride
      } else within = Math.min(within, header)
    }
    const nextTop = clamp((offsets.value[index] || 0) + within)
    const changed = Math.abs(nextTop - actualTop) > 0.01
    update(nextTop)
    if (changed) relocate(nextTop)
  })
  watch(windowed, () => {
    cancelTransition()
    update(actualTop)
  })
  onScopeDispose(cancelTransition)
  update(0)
  return {
    visibleItems,
    clamp,
    needsCover: (top: number, from: number) =>
      native &&
      windowed.value &&
      Math.abs(clamp(top) - clamp(from)) > viewport.value &&
      resolveCalendarTransition(offsets.value, from, top, viewport.value) === null,
    renderedItems,
    topSpace,
    bottomSpace,
    start,
    offsets,
    totalHeight,
    transitioning,
    prepare,
    observe,
    cancelTransition,
    update
  }
}
