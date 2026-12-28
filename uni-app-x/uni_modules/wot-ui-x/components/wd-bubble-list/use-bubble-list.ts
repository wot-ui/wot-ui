import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue'
import { createAiGenerationGuard } from '../../common/ai-contract'
import { createPublicResizeObserver } from '../wd-resize/observer'
import { bottomOf, countAppended, resolveBubbleListKeys, scrollForLayout, type BubbleListFollowState, type BubbleListLayout } from './state'
import type { BubbleListProps } from './types'

interface RectQuery {
  in: (scope: unknown) => RectQuery
  select: (selector: string) => { boundingClientRect: () => unknown }
  selectAll: (selector: string) => { boundingClientRect: () => unknown }
  exec: (callback: (result: unknown[]) => void) => void
}

declare const uni: { createSelectorQuery?: () => RectQuery }

const SCROLL_EPSILON = 1
const SCROLL_SETTLE_MS = 180
let instanceSequence = 0

function rectHeight(value: unknown): number {
  const height = (value as { height?: number } | null)?.height
  return typeof height === 'number' && Number.isFinite(height) && height >= 0 ? height : -1
}

export function useBubbleList(props: BubbleListProps, emitChange: (value: BubbleListFollowState) => void) {
  const instance = getCurrentInstance()
  const id = `wd-bubble-list-${++instanceSequence}`
  const viewportId = `${id}-viewport`
  const contentId = `${id}-content`
  const itemClass = `${id}-item`
  const viewportRef = ref<unknown>(null)
  const contentRef = ref<unknown>(null)
  const keys = computed(() => resolveBubbleListKeys(props.items, props.keyOption))
  const following = ref(true)
  const unreadCount = ref(0)
  const target = ref(0)
  const guard = createAiGenerationGuard()
  let layout: BubbleListLayout | null = null
  let position = 0
  let observed = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let active = false
  let querySequence = 0
  let committedSequence = 0
  let gestureUntil = 0
  let commandUntil = 0
  let pendingTarget: number | null = null

  function setFollow(value: boolean, count: number) {
    if (following.value === value && unreadCount.value === count) return
    following.value = value
    unreadCount.value = count
    emitChange({ following: value, unreadCount: count })
  }

  function moveTo(top: number) {
    position = top
    if (Math.abs(top - observed) <= SCROLL_EPSILON && pendingTarget === null) return
    if (pendingTarget === top && Date.now() <= commandUntil) return
    pendingTarget = top
    commandUntil = Date.now() + SCROLL_SETTLE_MS
    target.value = target.value === top ? top + 0.25 : top
  }

  function noteGesture() {
    gestureUntil = Date.now() + SCROLL_SETTLE_MS
    pendingTarget = null
    commandUntil = 0
  }

  function handleScroll(event: { detail?: { scrollTop?: number }; target?: unknown }) {
    const top = event.detail?.scrollTop ?? (event.target as { scrollTop?: number } | null)?.scrollTop
    if (typeof top !== 'number' || !Number.isFinite(top)) return
    observed = Math.max(0, top)
    const now = Date.now()
    if (pendingTarget !== null && now <= commandUntil && Math.abs(observed - pendingTarget) <= SCROLL_EPSILON) {
      pendingTarget = null
      return
    }
    if (now <= commandUntil && now > gestureUntil) return
    pendingTarget = null
    position = observed
    if (!layout) return
    const threshold = Number.isFinite(props.bottomThreshold) ? Math.max(0, props.bottomThreshold) : 16
    const atBottom = bottomOf(layout) - position <= threshold
    setFollow(atBottom, atBottom ? 0 : unreadCount.value)
  }

  function measure() {
    const generation = guard.current()
    const revision = ++querySequence
    const snapshot = keys.value
    const scope = instance?.proxy
    if (generation === null || !scope || typeof uni === 'undefined' || !uni.createSelectorQuery) return
    function commit(rects: unknown[]) {
      if (!active || generation === null || !guard.isCurrent(generation) || revision <= committedSequence) return
      if (keys.value.length !== snapshot.length || !snapshot.every((key, index) => keys.value[index] === key)) return
      const viewport = rectHeight(rects?.[0])
      const rows = snapshot.length ? rects?.[1] : []
      if (viewport <= 0 || !Array.isArray(rows) || rows.length !== snapshot.length) return
      const heights = rows.map(rectHeight)
      if (heights.some((height) => height < 0)) return
      committedSequence = revision
      const current = { keys: snapshot, heights, viewport }
      const top = scrollForLayout(layout, current, position, following.value)
      layout = current
      if (following.value || Math.abs(top - position) > SCROLL_EPSILON) moveTo(top)
    }
    try {
      const query = uni.createSelectorQuery().in(scope)
      query.select(`#${viewportId}`).boundingClientRect()
      if (snapshot.length) query.selectAll(`.${itemClass}`).boundingClientRect()
      query.exec(commit)
    } catch {
      return
    }
  }

  function refreshLayout() {
    if (!active || timer !== undefined) return
    timer = setTimeout(
      () => {
        timer = undefined
        void nextTick(() => {
          if (active) measure()
        })
      },
      props.streaming ? 32 : 0
    )
  }

  function scrollToBottom() {
    gestureUntil = 0
    setFollow(true, 0)
    refreshLayout()
  }

  function reset() {
    guard.invalidate()
    layout = null
    position = 0
    gestureUntil = 0
    pendingTarget = null
    commandUntil = Date.now() + SCROLL_SETTLE_MS
    setFollow(true, 0)
    refreshLayout()
  }

  watch(
    () => [props.sessionId, props.keyOption, keys.value] as const,
    ([session, option, current], [previousSession, previousOption, previous]) => {
      if (session !== previousSession || option !== previousOption || (!current.length && previous.length)) reset()
      else if (!following.value) setFollow(false, unreadCount.value + countAppended(previous, current))
      refreshLayout()
    }
  )
  watch(
    () => props.streaming,
    () => {
      guard.invalidate()
      refreshLayout()
    }
  )
  watch(
    [viewportRef, contentRef],
    ([viewport, content], _, onCleanup) => {
      const viewportObserver = createPublicResizeObserver(viewport, refreshLayout, viewportId)
      const contentObserver = createPublicResizeObserver(content, refreshLayout, contentId)
      onCleanup(() => {
        viewportObserver?.disconnect()
        contentObserver?.disconnect()
      })
    },
    { flush: 'post' }
  )
  onMounted(() => {
    active = true
    refreshLayout()
  })
  onUpdated(refreshLayout)
  onBeforeUnmount(() => {
    active = false
    guard.invalidate()
    if (timer !== undefined) clearTimeout(timer)
  })

  return {
    viewportId,
    contentId,
    itemClass,
    viewportRef,
    contentRef,
    keys,
    following,
    unreadCount,
    target,
    noteGesture,
    handleScroll,
    refreshLayout,
    scrollToBottom
  }
}
