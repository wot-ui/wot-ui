import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { addUnit, styleToString } from '../../common/props'
import {
  buildEntries,
  collectPayloadFromSections,
  computeDiffPlan,
  createMasonrySection,
  findShortestColumnIndex,
  isResponsiveColumnOption,
  isZeroGapValue,
  normalizeAddTime,
  normalizeColumnCount,
  normalizeSections,
  resolveEstimatedHeight,
  resolveLayoutStrategy,
  resolveNumericGap
} from './engine'
import { createWaterfallMeasureController } from './measure'
import type {
  WaterfallChangePayload,
  WaterfallEntry,
  WaterfallExpose,
  WaterfallItem,
  WaterfallItemClickPayload,
  WaterfallProps,
  WaterfallSection
} from './types'

interface WaterfallWindowHost {
  onWindowResize?: (callback: () => void) => void
  offWindowResize?: (callback: () => void) => void
}

declare const uni: WaterfallWindowHost | undefined

const RESIZE_DEBOUNCE_MS = 100
let waterfallInstanceSeq = 0

export interface WaterfallEmit {
  (event: 'load-start'): void
  (event: 'load-end', payload: WaterfallChangePayload): void
  (event: 'change', payload: WaterfallChangePayload): void
  (event: 'item-click', payload: WaterfallItemClickPayload): void
}

/**
 * 瀑布流核心状态编排 Composable（Wot UI X 独立实现）。
 */
export function useWaterfall(props: WaterfallProps, emit: WaterfallEmit) {
  const instance = getCurrentInstance()
  const measureController = createWaterfallMeasureController(instance?.proxy)

  const containerWidth = ref(0)
  const columnCount = computed(() => normalizeColumnCount(props.column, containerWidth.value))
  const columnGapValue = computed(() => addUnit(props.columnGap))
  const rowGapValue = computed(() => addUnit(props.rowGap))
  const numericRowGap = computed(() => resolveNumericGap(props.rowGap))

  let sectionSeq = 0
  const sectionsData = ref<WaterfallSection[]>([createMasonrySection(columnCount.value, sectionSeq++)])
  let columnHeights: number[] = new Array<number>(columnCount.value).fill(0)
  let trackedKeys: string[] = []
  const trackedSpanKeys = new Set<string>()
  const suppressedKeys = new Set<string>()
  let pendingQueue: WaterfallEntry[] = []
  let generation = 0
  let widthRequestSeq = 0
  let isProcessing = false
  let pendingIdleRefreshGeneration: number | null = null
  let usedMeasuredHeights = false
  let disposed = false
  let delayTimer: ReturnType<typeof setTimeout> | null = null
  let pendingWaitResolver: ((canContinue: boolean) => void) | null = null
  let renderTickTimer: ReturnType<typeof setTimeout> | null = null
  let pendingRenderTickResolver: ((canContinue: boolean) => void) | null = null
  const instanceSeq = waterfallInstanceSeq++
  let loadSeq = 0
  const pendingLoadTokens = new Set<string>()
  let resizeTimer: ReturnType<typeof setTimeout> | null = null
  let removeResizeListener: (() => void) | null = null

  const activeMasonryIndex = computed(() => {
    for (let i = sectionsData.value.length - 1; i >= 0; i--) {
      if (sectionsData.value[i]?.type === 'masonry') {
        return i
      }
    }
    return -1
  })

  // 缓存按列视图，仅在 useColumnSlot 启用且 sectionsData 变化时求值，避免每次渲染重复 .map()
  const sectionColumnItems = computed<WaterfallItem[][][]>(() =>
    sectionsData.value.map((section) => (section.type === 'masonry' ? section.columns.map((col) => col.map((entry) => entry.item)) : []))
  )

  const sectionColumnLoadTokens = computed<string[][][]>(() =>
    sectionsData.value.map((section) => (section.type === 'masonry' ? section.columns.map((col) => col.map((entry) => entry.loadToken)) : []))
  )

  function getSectionColumnLoadTokens(sectionIndex: number, colIndex: number): string[] {
    return sectionColumnLoadTokens.value[sectionIndex]?.[colIndex] ?? []
  }

  function prepareMeasuredEntry(entry: WaterfallEntry): WaterfallEntry {
    if (!props.waitLoad) return entry
    const loadToken = `${instanceSeq}:${loadSeq++}`
    pendingLoadTokens.add(loadToken)
    return { ...entry, loadToken }
  }

  async function refreshMeasuredColumnHeights(ticket: number) {
    if (disposed || ticket !== generation || !usedMeasuredHeights || isProcessing || pendingQueue.length > 0) return
    const tailSection = sectionsData.value[sectionsData.value.length - 1]
    if (!tailSection || tailSection.type !== 'masonry' || !tailSection.columns.some((col) => col.length > 0)) return
    if (!(await waitForRenderTick(ticket))) return
    if (disposed || ticket !== generation || !usedMeasuredHeights || isProcessing || pendingQueue.length > 0) return
    const measured = await measureController.measureColumns(columnCount.value)
    if (disposed || ticket !== generation || !usedMeasuredHeights || isProcessing || pendingQueue.length > 0 || !measured) return
    columnHeights = measured
  }

  function resumeAfterLoads() {
    if (pendingLoadTokens.size !== 0) return
    if (pendingWaitResolver !== null) {
      const resume = pendingWaitResolver
      pendingWaitResolver = null
      resume(true)
      return
    }
    if (!usedMeasuredHeights || pendingQueue.length > 0) return
    if (isProcessing) {
      pendingIdleRefreshGeneration = generation
      return
    }
    void refreshMeasuredColumnHeights(generation)
  }

  function clearRenderTickTimer() {
    if (renderTickTimer !== null) {
      clearTimeout(renderTickTimer)
      renderTickTimer = null
    }
    if (pendingRenderTickResolver !== null) {
      const resolve = pendingRenderTickResolver
      pendingRenderTickResolver = null
      resolve(false)
    }
  }

  function waitForRenderTick(ticket: number): Promise<boolean> {
    if (disposed || ticket !== generation) {
      return Promise.resolve(false)
    }
    return new Promise((resolve) => {
      clearRenderTickTimer()
      let settled = false
      const finish = (canContinue: boolean) => {
        if (settled) return
        settled = true
        if (renderTickTimer !== null) {
          clearTimeout(renderTickTimer)
          renderTickTimer = null
        }
        if (pendingRenderTickResolver === finish) {
          pendingRenderTickResolver = null
        }
        resolve(canContinue && !disposed && ticket === generation)
      }
      pendingRenderTickResolver = finish
      // 兜底防止部分小程序端在 setup 阶段首次 nextTick 挂起导致测量队列停滞
      renderTickTimer = setTimeout(() => finish(true), 32)
      void nextTick(() => finish(true))
    })
  }

  function clearDelayTimer() {
    if (delayTimer !== null) {
      clearTimeout(delayTimer)
      delayTimer = null
    }
    if (pendingWaitResolver !== null) {
      const resolve = pendingWaitResolver
      pendingWaitResolver = null
      resolve(false)
    }
  }

  function clearResizeTimer() {
    if (resizeTimer !== null) {
      clearTimeout(resizeTimer)
      resizeTimer = null
    }
  }

  function getSectionStyle(sectionIndex: number): string {
    if (sectionIndex === 0 || isZeroGapValue(rowGapValue.value)) return ''
    return styleToString({ 'margin-top': rowGapValue.value })
  }

  function getColumnStyle(colIndex: number): string {
    if (colIndex === 0 || isZeroGapValue(columnGapValue.value)) return ''
    return styleToString({ 'margin-left': columnGapValue.value })
  }

  function getItemStyle(itemIndex: number): string {
    if (itemIndex === 0 || isZeroGapValue(rowGapValue.value)) return ''
    return styleToString({ 'margin-top': rowGapValue.value })
  }

  function getSectionColumnItems(sectionIndex: number, colIndex: number): WaterfallItem[] {
    return sectionColumnItems.value[sectionIndex]?.[colIndex] ?? []
  }

  function buildChangePayload(): WaterfallChangePayload {
    const { columns, total } = collectPayloadFromSections(sectionsData.value, columnCount.value)
    return {
      columns,
      total,
      columnCount: columnCount.value
    }
  }

  function emitChange() {
    emit('change', buildChangePayload())
  }

  function emitLoadEnd() {
    emit('load-end', buildChangePayload())
  }

  function cancelPendingWork() {
    generation++
    pendingIdleRefreshGeneration = null
    clearRenderTickTimer()
    clearDelayTimer()
    measureController.cancelColumns()
    pendingQueue = []
    pendingLoadTokens.clear()
    isProcessing = false
  }

  function resetInternalState(colCount: number) {
    sectionsData.value = [createMasonrySection(colCount, sectionSeq++)]
    columnHeights = new Array<number>(colCount).fill(0)
    trackedKeys = []
    trackedSpanKeys.clear()
    usedMeasuredHeights = false
  }

  function ensureTailMasonrySection(sections: WaterfallSection[], colCount: number): WaterfallSection {
    const last = sections[sections.length - 1]
    if (last && last.type === 'masonry') {
      return last
    }
    const created = createMasonrySection(colCount, sectionSeq++)
    sections.push(created)
    columnHeights = new Array<number>(colCount).fill(0)
    return created
  }

  function waitForStep(waitMs: number, ticket: number): Promise<boolean> {
    if (props.waitLoad && pendingLoadTokens.size === 0) {
      return Promise.resolve(!disposed && ticket === generation)
    }
    if (waitMs <= 0) {
      pendingLoadTokens.clear()
      return Promise.resolve(!disposed && ticket === generation)
    }
    return new Promise((resolve) => {
      clearDelayTimer()
      pendingWaitResolver = (canContinue: boolean) => {
        if (delayTimer !== null) {
          clearTimeout(delayTimer)
          delayTimer = null
        }
        resolve(canContinue && !disposed && ticket === generation)
      }
      delayTimer = setTimeout(() => {
        delayTimer = null
        pendingLoadTokens.clear()
        const done = pendingWaitResolver
        pendingWaitResolver = null
        done?.(true)
      }, waitMs)
    })
  }

  function cloneSections(sections: WaterfallSection[]): WaterfallSection[] {
    return sections.map((section) =>
      section.type === 'masonry'
        ? {
            ...section,
            columns: section.columns.map((col) => col.slice())
          }
        : { ...section }
    )
  }

  function appendEntryToSectionsSynchronously(sections: WaterfallSection[], entry: WaterfallEntry, strategy: 'estimate' | 'order') {
    const colCount = columnCount.value

    if (entry.isSpan) {
      const last = sections[sections.length - 1]
      if (last && last.type === 'masonry' && last.columns.every((col) => col.length === 0)) {
        sections.pop()
      }
      sections.push({
        type: 'span',
        key: `span-${entry.key}`,
        columns: [],
        entry
      })
      columnHeights = new Array<number>(colCount).fill(0)
      return
    }

    const masonry = ensureTailMasonrySection(sections, colCount)
    let targetCol = 0

    if (strategy === 'order') {
      const sectionItemCount = masonry.columns.reduce((sum, col) => sum + col.length, 0)
      targetCol = sectionItemCount % colCount
      columnHeights[targetCol] = (columnHeights[targetCol] ?? 0) + 1
    } else {
      targetCol = findShortestColumnIndex(columnHeights)
      const estimated = resolveEstimatedHeight(entry.item, entry.index, {
        estimateHeight: props.estimateHeight,
        heightKey: props.heightKey,
        widthKey: props.widthKey
      })
      const weight = estimated !== null ? estimated : 100
      const targetList = masonry.columns[targetCol]
      const gapExtra = targetList && targetList.length > 0 ? numericRowGap.value : 0
      columnHeights[targetCol] = (columnHeights[targetCol] ?? 0) + weight + gapExtra
    }

    const targetList = masonry.columns[targetCol]
    if (targetList) {
      targetList.push(entry)
    }
  }

  function distributeSynchronously(entries: WaterfallEntry[], strategy: 'estimate' | 'order') {
    if (entries.length === 0) return
    emit('load-start')
    const nextSections = cloneSections(sectionsData.value)
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i]
      if (entry) appendEntryToSectionsSynchronously(nextSections, entry, strategy)
    }
    sectionsData.value = nextSections
    emitChange()
    emitLoadEnd()
  }

  async function processMeasureQueue(ticket: number) {
    if (isProcessing || disposed || ticket !== generation) return
    if (pendingQueue.length === 0) return

    isProcessing = true
    usedMeasuredHeights = true
    emit('load-start')

    const colCount = columnCount.value
    const stepWaitMs = props.waitLoad ? normalizeAddTime(props.maxWait) : normalizeAddTime(props.addTime)

    try {
      while (pendingQueue.length > 0) {
        if (disposed || ticket !== generation) return
        pendingIdleRefreshGeneration = null

        const peek = pendingQueue[0]
        if (!peek) break

        if (peek.isSpan) {
          const entry = pendingQueue.shift()
          if (!entry) break
          const nextSections = cloneSections(sectionsData.value)
          const last = nextSections[nextSections.length - 1]
          if (last && last.type === 'masonry' && last.columns.every((col) => col.length === 0)) {
            nextSections.pop()
          }
          nextSections.push({
            type: 'span',
            key: `span-${entry.key}`,
            columns: [],
            entry
          })
          columnHeights = new Array<number>(colCount).fill(0)
          pendingLoadTokens.clear()
          sectionsData.value = nextSections
          emitChange()
          continue
        }

        const currentLast = sectionsData.value[sectionsData.value.length - 1]
        const isTailEmptyMasonry = !currentLast || currentLast.type === 'span' || currentLast.columns.every((col) => col.length === 0)
        if (isTailEmptyMasonry) {
          const nextSections = cloneSections(sectionsData.value)
          const masonry = ensureTailMasonrySection(nextSections, colCount)
          let placed = 0
          while (placed < colCount && pendingQueue.length > 0 && !pendingQueue[0]?.isSpan) {
            const entry = pendingQueue.shift()
            const targetCol = masonry.columns[placed]
            if (entry && targetCol) {
              targetCol.push(prepareMeasuredEntry(entry))
              columnHeights[placed] = (columnHeights[placed] ?? 0) + 1
              placed++
            } else {
              break
            }
          }
          if (placed > 0) {
            sectionsData.value = nextSections
            emitChange()
            if (pendingQueue.length === 0) {
              if (!(await waitForRenderTick(ticket))) return
              if (pendingQueue.length > 0) continue
              const finalMeasured = await measureController.measureColumns(colCount)
              if (disposed || ticket !== generation) return
              if (finalMeasured) {
                columnHeights = finalMeasured
              }
            }
            continue
          }
        }

        if (!(await waitForRenderTick(ticket))) return

        const canContinue = await waitForStep(stepWaitMs, ticket)
        if (!canContinue) return
        if (!(await waitForRenderTick(ticket))) return
        if (pendingQueue.length === 0 || pendingQueue[0]?.isSpan) continue

        const measured = await measureController.measureColumns(colCount)
        if (disposed || ticket !== generation) return

        if (measured) {
          columnHeights = measured
        }

        if (pendingQueue[0]?.isSpan) continue
        const entry = pendingQueue.shift()
        if (!entry) break

        const targetCol = findShortestColumnIndex(columnHeights)
        const nextSections = cloneSections(sectionsData.value)
        const masonry = ensureTailMasonrySection(nextSections, colCount)
        const targetList = masonry.columns[targetCol]
        if (targetList) {
          targetList.push(prepareMeasuredEntry(entry))
        }
        sectionsData.value = nextSections

        if (!measured) {
          columnHeights[targetCol] = (columnHeights[targetCol] ?? 0) + 1
        }
        emitChange()

        if (pendingQueue.length === 0) {
          if (!(await waitForRenderTick(ticket))) return
          if (pendingQueue.length > 0) continue
          const finalMeasured = await measureController.measureColumns(colCount)
          if (disposed || ticket !== generation) return
          if (finalMeasured) {
            columnHeights = finalMeasured
          }
        }
      }

      if (!disposed && ticket === generation) {
        emitLoadEnd()
      }
    } finally {
      if (ticket === generation) {
        isProcessing = false
        const shouldIdleRefresh = pendingIdleRefreshGeneration === ticket
        pendingIdleRefreshGeneration = null
        if (shouldIdleRefresh && !disposed && usedMeasuredHeights && pendingQueue.length === 0) {
          void refreshMeasuredColumnHeights(ticket)
        }
      }
    }
  }

  function enqueueEntries(entries: WaterfallEntry[]) {
    if (entries.length === 0) return

    const strategy = resolveLayoutStrategy(props.mode, props.list, {
      estimateHeight: props.estimateHeight,
      heightKey: props.heightKey,
      widthKey: props.widthKey,
      spanKey: props.spanKey
    })

    // 尚未排完的测量队列必须先消费，避免新增预估数据越过已有通栏。
    if (!isProcessing && pendingQueue.length === 0 && (strategy === 'estimate' || strategy === 'order')) {
      pendingIdleRefreshGeneration = null
      clearRenderTickTimer()
      measureController.cancelColumns()
      pendingLoadTokens.clear()
      if (strategy === 'estimate' && usedMeasuredHeights) recalculateEstimatedColumnHeights()
      usedMeasuredHeights = false
      distributeSynchronously(entries, strategy)
      return
    }

    pendingQueue.push(...entries)
    if (!isProcessing) {
      void processMeasureQueue(generation)
    }
  }

  function recalculateEstimatedColumnHeights() {
    const strategy = resolveLayoutStrategy(props.mode, props.list, {
      estimateHeight: props.estimateHeight,
      heightKey: props.heightKey,
      widthKey: props.widthKey,
      spanKey: props.spanKey
    })
    const colCount = columnCount.value
    const nextHeights = new Array<number>(colCount).fill(0)
    const activeIdx = activeMasonryIndex.value
    const activeSection = activeIdx >= 0 ? sectionsData.value[activeIdx] : undefined

    if (activeSection && activeSection.type === 'masonry') {
      for (let colIndex = 0; colIndex < colCount; colIndex++) {
        const col = activeSection.columns[colIndex] ?? []
        for (let i = 0; i < col.length; i++) {
          const entry = col[i]
          if (!entry) continue
          if (strategy === 'estimate') {
            const estimated = resolveEstimatedHeight(entry.item, entry.index, {
              estimateHeight: props.estimateHeight,
              heightKey: props.heightKey,
              widthKey: props.widthKey
            })
            const weight = estimated !== null ? estimated : 100
            nextHeights[colIndex] = (nextHeights[colIndex] ?? 0) + weight + (i > 0 ? numericRowGap.value : 0)
          } else {
            nextHeights[colIndex] = (nextHeights[colIndex] ?? 0) + 1
          }
        }
      }
    }
    columnHeights = nextHeights
  }

  function updateRenderedEntries(existingUpdates: Map<string, WaterfallEntry>, removedKeys?: Set<string>, emitOnMutate = true) {
    let mutated = false
    const nextSections: WaterfallSection[] = []

    for (let s = 0; s < sectionsData.value.length; s++) {
      const section = sectionsData.value[s]
      if (!section) continue
      if (section.type === 'span' && section.entry) {
        if (removedKeys && removedKeys.has(section.entry.key)) {
          mutated = true
          continue
        }
        const nextEntry = existingUpdates.get(section.entry.key)
        if (nextEntry) {
          if (nextEntry.item !== section.entry.item || nextEntry.index !== section.entry.index) {
            mutated = true
          }
          nextSections.push({ ...section, entry: nextEntry })
        } else {
          nextSections.push(section)
        }
        continue
      }

      const updatedColumns = section.columns.map((col) => {
        const updatedCol: WaterfallEntry[] = []
        for (let i = 0; i < col.length; i++) {
          const current = col[i]
          if (!current) continue
          if (removedKeys && removedKeys.has(current.key)) {
            pendingLoadTokens.delete(current.loadToken)
            mutated = true
            continue
          }
          const nextEntry = existingUpdates.get(current.key)
          if (nextEntry) {
            if (nextEntry.item !== current.item || nextEntry.index !== current.index) {
              mutated = true
            }
            updatedCol.push({ ...nextEntry, loadToken: current.loadToken })
          } else {
            updatedCol.push(current)
          }
        }
        return updatedCol
      })
      nextSections.push({ ...section, columns: updatedColumns })
    }

    if (pendingQueue.length > 0) {
      const nextQueue: WaterfallEntry[] = []
      for (let i = 0; i < pendingQueue.length; i++) {
        const current = pendingQueue[i]
        if (!current) continue
        if (removedKeys && removedKeys.has(current.key)) {
          mutated = true
          continue
        }
        const nextEntry = existingUpdates.get(current.key)
        nextQueue.push(nextEntry ?? current)
      }
      pendingQueue = nextQueue
    }

    if (mutated) {
      const colCount = columnCount.value
      const normalized = normalizeSections(nextSections, colCount)
      sectionsData.value = normalized.length > 0 ? normalized : [createMasonrySection(colCount, sectionSeq++)]
      recalculateEstimatedColumnHeights()
      resumeAfterLoads()
      if (emitOnMutate || (removedKeys && removedKeys.size > 0)) {
        emitChange()
      }
    }
  }

  function syncList(list: WaterfallItem[], forceReset = false) {
    const source = Array.isArray(list) ? list : []
    syncEntries(buildEntries(source, props.idKey, props.spanKey), forceReset)
  }

  function trackEntries(entries: WaterfallEntry[]) {
    trackedSpanKeys.clear()
    trackedKeys = entries.map((entry) => {
      if (entry.isSpan) trackedSpanKeys.add(entry.key)
      return entry.key
    })
  }

  function syncEntries(rawEntries: WaterfallEntry[], forceReset = false) {
    const colCount = columnCount.value

    if (forceReset) {
      suppressedKeys.clear()
      cancelPendingWork()
      resetInternalState(colCount)
      trackEntries(rawEntries)
      if (rawEntries.length === 0) {
        emitChange()
        emitLoadEnd()
        return
      }
      enqueueEntries(rawEntries)
      return
    }

    if (rawEntries.length === 0) {
      suppressedKeys.clear()
    } else if (suppressedKeys.size > 0) {
      const rawKeySet = new Set(rawEntries.map((entry) => entry.key))
      for (const key of suppressedKeys) {
        if (!rawKeySet.has(key)) {
          suppressedKeys.delete(key)
        }
      }
    }

    const nextEntries = suppressedKeys.size > 0 ? rawEntries.filter((entry) => !suppressedKeys.has(entry.key)) : rawEntries
    const plan = computeDiffPlan(trackedKeys, nextEntries)

    if (plan.type === 'empty') {
      const hadData = trackedKeys.length > 0 || collectPayloadFromSections(sectionsData.value, colCount).total > 0
      cancelPendingWork()
      resetInternalState(colCount)
      if (hadData) {
        emitChange()
        emitLoadEnd()
      }
      return
    }

    // 即使 key 未变，普通卡片与通栏之间切换也需要重新分段。
    let spanChanged = false
    if (plan.type === 'append' || plan.type === 'subset') {
      for (const entry of plan.existingUpdates.values()) {
        if (trackedSpanKeys.has(entry.key) !== entry.isSpan) {
          spanChanged = true
          break
        }
      }
    }

    if (!spanChanged && plan.type === 'append') {
      trackEntries(nextEntries)
      updateRenderedEntries(plan.existingUpdates, undefined, plan.appended.length === 0)
      enqueueEntries(plan.appended)
      return
    }

    if (!spanChanged && plan.type === 'subset') {
      trackEntries(nextEntries)
      updateRenderedEntries(plan.existingUpdates, plan.removedKeys)
      return
    }

    cancelPendingWork()
    resetInternalState(colCount)
    trackEntries(nextEntries)
    enqueueEntries(nextEntries)
  }

  function handleItemClick(entry: WaterfallEntry, columnIndex: number, itemIndex: number) {
    emit('item-click', {
      item: entry.item,
      index: entry.index,
      columnIndex,
      itemIndex,
      isSpan: false
    })
  }

  function handleSpanClick(entry: WaterfallEntry) {
    emit('item-click', {
      item: entry.item,
      index: entry.index,
      columnIndex: 0,
      itemIndex: 0,
      isSpan: true
    })
  }

  async function syncResponsiveWidth() {
    if (!isResponsiveColumnOption(props.column) || disposed) return
    const requestId = ++widthRequestSeq
    measureController.cancelWidth()
    const width = await measureController.measureContainerWidth()
    if (disposed || requestId !== widthRequestSeq || !isResponsiveColumnOption(props.column) || width === null) return
    if (width !== containerWidth.value) {
      containerWidth.value = width
    }
  }

  function setupResponsiveListener() {
    if (removeResizeListener) {
      removeResizeListener()
      removeResizeListener = null
    }
    clearResizeTimer()
    if (!isResponsiveColumnOption(props.column)) {
      widthRequestSeq++
      measureController.cancelWidth()
      return
    }

    void syncResponsiveWidth()

    const cleanups: (() => void)[] = []
    const onResize = () => {
      clearResizeTimer()
      resizeTimer = setTimeout(() => {
        resizeTimer = null
        void syncResponsiveWidth()
      }, RESIZE_DEBOUNCE_MS)
    }

    // uni-app x 编译器仅对直接的 uni.onWindowResize / uni.offWindowResize 执行按需注入
    if (typeof uni !== 'undefined' && typeof uni.onWindowResize === 'function') {
      uni.onWindowResize(onResize)
      cleanups.push(() => {
        if (typeof uni !== 'undefined' && typeof uni.offWindowResize === 'function') {
          uni.offWindowResize(onResize)
        }
      })
    }

    // #ifdef WEB
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', onResize)
      cleanups.push(() => {
        window.removeEventListener('resize', onResize)
      })
    }
    // #endif

    if (cleanups.length > 0) {
      removeResizeListener = () => {
        clearResizeTimer()
        for (let i = 0; i < cleanups.length; i++) {
          cleanups[i]?.()
        }
      }
    }
  }

  function relayout() {
    if (isResponsiveColumnOption(props.column)) {
      void syncResponsiveWidth()
    }
    syncList(props.list, true)
  }

  function clear() {
    const hadData = trackedKeys.length > 0 || collectPayloadFromSections(sectionsData.value, columnCount.value).total > 0
    suppressedKeys.clear()
    cancelPendingWork()
    resetInternalState(columnCount.value)
    if (hadData) {
      emitChange()
    }
  }

  function remove(id: string | number): boolean {
    const targetKey = `id:${String(id)}`
    const keyIndex = trackedKeys.indexOf(targetKey)
    if (keyIndex === -1) {
      return false
    }
    trackedKeys.splice(keyIndex, 1)
    trackedSpanKeys.delete(targetKey)
    suppressedKeys.add(targetKey)
    updateRenderedEntries(new Map(), new Set([targetKey]))
    return true
  }

  function notifyLoad(loadToken: string) {
    if (disposed || !pendingLoadTokens.delete(loadToken)) return
    resumeAfterLoads()
  }

  function getColumnHeights(): number[] {
    return columnHeights.slice()
  }

  watch(
    () => buildEntries(Array.isArray(props.list) ? props.list : [], props.idKey, props.spanKey),
    (entries) => syncEntries(entries),
    { immediate: true }
  )

  watch([columnCount, () => props.mode, () => props.heightKey, () => props.widthKey, () => props.estimateHeight], () => {
    syncList(props.list, true)
  })

  watch(
    () => props.column,
    () => {
      setupResponsiveListener()
    }
  )

  onMounted(() => {
    setupResponsiveListener()
  })

  onBeforeUnmount(() => {
    disposed = true
    widthRequestSeq++
    if (removeResizeListener) {
      removeResizeListener()
      removeResizeListener = null
    }
    clearResizeTimer()
    cancelPendingWork()
    measureController.dispose()
  })

  const expose: WaterfallExpose = {
    relayout,
    clear,
    remove,
    notifyLoad,
    getColumnHeights
  }

  return {
    columnCount,
    sectionsData,
    activeMasonryIndex,
    getSectionStyle,
    getColumnStyle,
    getItemStyle,
    getSectionColumnItems,
    getSectionColumnLoadTokens,
    handleItemClick,
    handleSpanClick,
    expose
  }
}
