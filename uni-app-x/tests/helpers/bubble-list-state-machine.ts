export type BubbleListItemId = string | number
export type BubbleListItemType = string | number

export type BubbleListItem = {
  id: BubbleListItemId
  type: BubbleListItemType
  height: number
  content?: unknown
  [key: string]: unknown
}

export type BubbleListItemPatch = Partial<Pick<BubbleListItem, 'type' | 'height' | 'content'>> & Record<string, unknown>

export type BubbleListRenderingStrategy = 'visible-window' | 'native-recycling'

export type BubbleListFollowMode = 'following' | 'paused'
export type BubbleListRenderer = 'scroll-view-mvp' | 'x-list-view'
export type BubbleListScrollReason =
  | 'session-start'
  | 'append'
  | 'stream-chunk'
  | 'item-resize'
  | 'prepend-history'
  | 'reorder'
  | 'resume-follow'
  | 'viewport-change'

export type BubbleListCancelReason = 'user-interaction' | 'data-changed' | 'superseded'

export type BubbleListScrollCommand = {
  top: number
  token: number
  generation: number
  reason: BubbleListScrollReason
  animated: boolean
}

export type BubbleListEffect =
  | { type: 'scroll'; command: BubbleListScrollCommand }
  | { type: 'cancel-scroll'; token: number; generation: number; reason: BubbleListCancelReason }

export type BubbleListState = {
  sessionId: string
  generation: number
  generationExhausted: boolean
  items: BubbleListItem[]
  followMode: BubbleListFollowMode
  scrollTop: number
  viewportHeight: number
  keyboardInset: number
  safeAreaBottom: number
  newMessageCount: number
  streamingMessageId: string | null
  pendingScrollToken: number | null
  pendingScrollGeneration: number | null
  nextScrollToken: number
}

export type BubbleListViewportEvent = {
  viewportHeight?: number
  keyboardInset?: number
  safeAreaBottom?: number
}

export type BubbleListEvent =
  | { type: 'session-start'; sessionId: string; items?: readonly BubbleListItem[]; viewport?: BubbleListViewportEvent }
  | { type: 'append'; items: readonly BubbleListItem[] }
  | { type: 'prepend-history'; items: readonly BubbleListItem[] }
  | { type: 'reorder'; items: readonly BubbleListItem[] }
  | { type: 'clear' }
  | { type: 'user-scroll'; scrollTop: number }
  | { type: 'programmatic-scroll'; scrollTop: number; token: number; generation: number }
  | { type: 'resume-follow' }
  | { type: 'set-viewport'; viewport: BubbleListViewportEvent }
  | { type: 'resize-item'; id: BubbleListItemId; height: number }
  | { type: 'stream-start'; messageId: string; generation?: number }
  | { type: 'stream-chunk'; messageId: string; generation: number; patch: BubbleListItemPatch }
  | { type: 'stream-batch'; messageId: string; generation: number; patches: readonly BubbleListItemPatch[] }
  | { type: 'stream-stop'; messageId: string; generation: number }

export type BubbleListContainerScrollEvent =
  | { source: 'user'; scrollTop: number }
  | { source: 'programmatic'; scrollTop: number; token: number; generation: number }

export type BubbleListTransition = {
  state: BubbleListState
  effects: BubbleListEffect[]
  ignored: boolean
  reason?: string
}

export type BubbleListContainerContract = {
  renderer: BubbleListRenderer
  renderingStrategy: BubbleListRenderingStrategy
  nativeRecycling: boolean
  visibleWindow: boolean
  dynamicHeight: true
  stableKeys: true
  itemTypes: true
  stableKeyField: 'id'
  itemTypeField: 'type'
  scrollEventsRequireSource: true
  programmaticScrollRequiresToken: true
}

export type BubbleListRenderRecord = {
  index: number
  stableId: BubbleListItemId
  itemType: BubbleListItemType
  height: number
  item: BubbleListItem
}

type BubbleListAnchor = {
  id: BubbleListItemId
  offset: number
}

const DEFAULT_VIEWPORT_HEIGHT = 640
const DEFAULT_ITEM_HEIGHT = 48
const BOTTOM_EPSILON = 1

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function nonNegative(value: unknown, fallback = 0): number {
  return Math.max(0, finiteNumber(value, fallback))
}

function positiveHeight(value: unknown): number {
  return Math.max(1, finiteNumber(value, DEFAULT_ITEM_HEIGHT))
}

function idKey(id: BubbleListItemId): string {
  return `${typeof id}:${String(id)}`
}

function normalizeItem(item: BubbleListItem): BubbleListItem {
  if (item === null || typeof item !== 'object') throw new TypeError('BubbleList item must be an object')
  if (typeof item.id !== 'string' && typeof item.id !== 'number') {
    throw new TypeError('BubbleList item id must be a string or number')
  }
  if (typeof item.id === 'number' && !Number.isFinite(item.id)) {
    throw new TypeError('BubbleList item id must be finite')
  }
  if (typeof item.id === 'string' && !item.id.trim()) {
    throw new TypeError('BubbleList item id must be non-empty')
  }
  if (typeof item.type !== 'string' && typeof item.type !== 'number') {
    throw new TypeError('BubbleList item type must be a string or number')
  }
  return { ...item, height: positiveHeight(item.height) }
}

function normalizeItems(items: readonly BubbleListItem[]): BubbleListItem[] {
  const seen = new Set<string>()
  return items.map((item) => {
    const normalized = normalizeItem(item)
    const key = idKey(normalized.id)
    if (seen.has(key)) throw new Error(`Duplicate BubbleList item id: ${String(normalized.id)}`)
    seen.add(key)
    return normalized
  })
}

function cloneState(state: BubbleListState): BubbleListState {
  return { ...state, items: state.items.map((item) => ({ ...item })) }
}

function getItemIndex(items: readonly BubbleListItem[], id: BubbleListItemId): number {
  const key = idKey(id)
  return items.findIndex((item) => idKey(item.id) === key)
}

function getItemTop(items: readonly BubbleListItem[], index: number): number {
  let top = 0
  for (let current = 0; current < index; current += 1) top += items[current].height
  return top
}

function readAnchor(items: readonly BubbleListItem[], scrollTop: number): BubbleListAnchor | null {
  if (items.length === 0) return null
  let top = 0
  for (const item of items) {
    if (top + item.height > scrollTop || item === items[items.length - 1]) {
      return { id: item.id, offset: scrollTop - top }
    }
    top += item.height
  }
  return null
}

function clampScrollTop(state: BubbleListState, scrollTop: number): number {
  return Math.min(
    Math.max(0, finiteNumber(scrollTop, 0)),
    getBottomScrollTop(state.items, state.viewportHeight, state.keyboardInset, state.safeAreaBottom)
  )
}

function preserveAnchor(state: BubbleListState, anchor: BubbleListAnchor | null, fallback: number): number {
  if (anchor === null) return clampScrollTop(state, fallback)
  const index = getItemIndex(state.items, anchor.id)
  if (index < 0) return clampScrollTop(state, fallback)
  return clampScrollTop(state, getItemTop(state.items, index) + anchor.offset)
}

function cancelPendingScroll(state: BubbleListState, effects: BubbleListEffect[], reason: BubbleListCancelReason): void {
  if (state.pendingScrollToken !== null && state.pendingScrollGeneration !== null) {
    effects.push({
      type: 'cancel-scroll',
      token: state.pendingScrollToken,
      generation: state.pendingScrollGeneration,
      reason
    })
  }
  state.pendingScrollToken = null
  state.pendingScrollGeneration = null
}

function requestBottom(state: BubbleListState, effects: BubbleListEffect[], reason: BubbleListScrollReason, animated = false): void {
  cancelPendingScroll(state, effects, 'superseded')
  const top = getBottomScrollTop(state.items, state.viewportHeight, state.keyboardInset, state.safeAreaBottom)
  state.scrollTop = top
  if (state.items.length === 0) return

  const token = state.nextScrollToken
  state.nextScrollToken += 1
  state.pendingScrollToken = token
  state.pendingScrollGeneration = state.generation
  effects.push({
    type: 'scroll',
    command: {
      top,
      token,
      generation: state.generation,
      reason,
      animated
    }
  })
}

function invalidateData(state: BubbleListState, effects: BubbleListEffect[]): boolean {
  cancelPendingScroll(state, effects, 'data-changed')
  state.streamingMessageId = null
  if (!Number.isSafeInteger(state.generation) || state.generation < 0 || state.generation >= Number.MAX_SAFE_INTEGER) {
    state.generationExhausted = true
    return false
  }
  state.generation += 1
  return true
}

function appendItems(state: BubbleListState, effects: BubbleListEffect[], items: readonly BubbleListItem[]): void {
  const normalized = normalizeItems(items)
  const existing = new Set(state.items.map((item) => idKey(item.id)))
  for (const item of normalized) {
    if (existing.has(idKey(item.id))) throw new Error(`Duplicate BubbleList item id: ${String(item.id)}`)
  }
  if (normalized.length === 0) return
  state.items = [...state.items, ...normalized]
  if (state.followMode === 'following') {
    requestBottom(state, effects, 'append')
  } else {
    state.newMessageCount += normalized.length
    state.scrollTop = clampScrollTop(state, state.scrollTop)
  }
}

function patchItem(state: BubbleListState, id: BubbleListItemId, patch: BubbleListItemPatch): boolean {
  const index = getItemIndex(state.items, id)
  if (index < 0) return false
  const item = state.items[index]
  state.items[index] = {
    ...item,
    ...patch,
    id: item.id,
    height: patch.height === undefined ? item.height : positiveHeight(patch.height)
  }
  return true
}

function applyViewport(state: BubbleListState, viewport: BubbleListViewportEvent): void {
  if (viewport.viewportHeight !== undefined) state.viewportHeight = nonNegative(viewport.viewportHeight)
  if (viewport.keyboardInset !== undefined) state.keyboardInset = nonNegative(viewport.keyboardInset)
  if (viewport.safeAreaBottom !== undefined) state.safeAreaBottom = nonNegative(viewport.safeAreaBottom)
}

function ignored(state: BubbleListState, reason: string): BubbleListTransition {
  return { state: cloneState(state), effects: [], ignored: true, reason }
}

export function getContentHeight(items: readonly BubbleListItem[]): number {
  return items.reduce((total, item) => total + positiveHeight(item.height), 0)
}

export function getEffectiveViewportHeight(viewportHeight: number, keyboardInset = 0, safeAreaBottom = 0): number {
  return Math.max(0, nonNegative(viewportHeight) - nonNegative(keyboardInset) - nonNegative(safeAreaBottom))
}

export function getBottomScrollTop(items: readonly BubbleListItem[], viewportHeight: number, keyboardInset = 0, safeAreaBottom = 0): number {
  return Math.max(0, getContentHeight(items) - getEffectiveViewportHeight(viewportHeight, keyboardInset, safeAreaBottom))
}

export function buildBubbleListRenderRecords(items: readonly BubbleListItem[]): BubbleListRenderRecord[] {
  return items.map((item, index) => ({
    index,
    stableId: item.id,
    itemType: item.type,
    height: positiveHeight(item.height),
    item
  }))
}

export function createBubbleListContainerContract(renderer: BubbleListRenderer): BubbleListContainerContract {
  const nativeRecycling = renderer === 'x-list-view'
  return {
    renderer,
    renderingStrategy: nativeRecycling ? 'native-recycling' : 'visible-window',
    nativeRecycling,
    visibleWindow: !nativeRecycling,
    dynamicHeight: true,
    stableKeys: true,
    itemTypes: true,
    stableKeyField: 'id',
    itemTypeField: 'type',
    scrollEventsRequireSource: true,
    programmaticScrollRequiresToken: true
  }
}

export function createBubbleListState(options: {
  sessionId: string
  items?: readonly BubbleListItem[]
  viewportHeight?: number
  keyboardInset?: number
  safeAreaBottom?: number
}): BubbleListState {
  const items = normalizeItems(options.items ?? [])
  const state: BubbleListState = {
    sessionId: options.sessionId,
    generation: 0,
    generationExhausted: false,
    items,
    followMode: 'following',
    scrollTop: 0,
    viewportHeight: nonNegative(options.viewportHeight, DEFAULT_VIEWPORT_HEIGHT),
    keyboardInset: nonNegative(options.keyboardInset),
    safeAreaBottom: nonNegative(options.safeAreaBottom),
    newMessageCount: 0,
    streamingMessageId: null,
    pendingScrollToken: null,
    pendingScrollGeneration: null,
    nextScrollToken: 1
  }
  state.scrollTop = getBottomScrollTop(state.items, state.viewportHeight, state.keyboardInset, state.safeAreaBottom)
  return state
}

export function reduceBubbleListState(state: BubbleListState, event: BubbleListEvent): BubbleListTransition {
  if (state.generationExhausted) return ignored(state, 'generation-exhausted')
  const next = cloneState(state)
  const effects: BubbleListEffect[] = []

  switch (event.type) {
    case 'session-start': {
      if (!invalidateData(next, effects)) return { state: next, effects, ignored: true, reason: 'generation-exhausted' }
      next.sessionId = event.sessionId
      next.items = normalizeItems(event.items ?? [])
      next.followMode = 'following'
      next.scrollTop = 0
      next.newMessageCount = 0
      next.streamingMessageId = null
      if (event.viewport) applyViewport(next, event.viewport)
      requestBottom(next, effects, 'session-start')
      return { state: next, effects, ignored: false }
    }
    case 'append':
      appendItems(next, effects, event.items)
      return { state: next, effects, ignored: false }
    case 'prepend-history': {
      const anchor = readAnchor(next.items, next.scrollTop)
      const incoming = normalizeItems(event.items)
      const existing = new Set(next.items.map((item) => idKey(item.id)))
      for (const item of incoming) {
        if (existing.has(idKey(item.id))) throw new Error(`Duplicate BubbleList item id: ${String(item.id)}`)
      }
      next.items = [...incoming, ...next.items]
      if (next.followMode === 'following') requestBottom(next, effects, 'prepend-history')
      else next.scrollTop = preserveAnchor(next, anchor, next.scrollTop)
      return { state: next, effects, ignored: false }
    }
    case 'reorder': {
      const anchor = readAnchor(next.items, next.scrollTop)
      if (!invalidateData(next, effects)) return { state: next, effects, ignored: true, reason: 'generation-exhausted' }
      next.items = normalizeItems(event.items)
      if (next.followMode === 'following') requestBottom(next, effects, 'reorder')
      else next.scrollTop = preserveAnchor(next, anchor, next.scrollTop)
      return { state: next, effects, ignored: false }
    }
    case 'clear':
      if (!invalidateData(next, effects)) return { state: next, effects, ignored: true, reason: 'generation-exhausted' }
      next.items = []
      next.followMode = 'following'
      next.scrollTop = 0
      next.newMessageCount = 0
      return { state: next, effects, ignored: false }
    case 'user-scroll': {
      cancelPendingScroll(next, effects, 'user-interaction')
      next.scrollTop = clampScrollTop(next, event.scrollTop)
      const atBottom = getBottomScrollTop(next.items, next.viewportHeight, next.keyboardInset, next.safeAreaBottom) - next.scrollTop <= BOTTOM_EPSILON
      if (atBottom) {
        next.followMode = 'following'
        next.newMessageCount = 0
      } else {
        next.followMode = 'paused'
      }
      return { state: next, effects, ignored: false }
    }
    case 'programmatic-scroll':
      if (event.generation !== next.pendingScrollGeneration || event.token !== next.pendingScrollToken) {
        return ignored(state, 'stale-programmatic-scroll')
      }
      next.scrollTop = clampScrollTop(next, event.scrollTop)
      next.pendingScrollToken = null
      next.pendingScrollGeneration = null
      if (
        next.followMode === 'following' &&
        getBottomScrollTop(next.items, next.viewportHeight, next.keyboardInset, next.safeAreaBottom) - next.scrollTop <= BOTTOM_EPSILON
      ) {
        next.newMessageCount = 0
      }
      return { state: next, effects, ignored: false }
    case 'resume-follow':
      next.followMode = 'following'
      next.newMessageCount = 0
      requestBottom(next, effects, 'resume-follow', true)
      return { state: next, effects, ignored: false }
    case 'set-viewport':
      applyViewport(next, event.viewport)
      if (next.followMode === 'following') requestBottom(next, effects, 'viewport-change')
      else next.scrollTop = clampScrollTop(next, next.scrollTop)
      return { state: next, effects, ignored: false }
    case 'resize-item': {
      const index = getItemIndex(next.items, event.id)
      if (index < 0) return ignored(state, 'unknown-item')
      const anchor = next.followMode === 'paused' ? readAnchor(next.items, next.scrollTop) : null
      const previousHeight = next.items[index].height
      next.items[index] = { ...next.items[index], height: positiveHeight(event.height) }
      if (previousHeight !== next.items[index].height) {
        if (next.followMode === 'following') requestBottom(next, effects, 'item-resize')
        else next.scrollTop = preserveAnchor(next, anchor, next.scrollTop)
      }
      return { state: next, effects, ignored: false }
    }
    case 'stream-start':
      if (event.generation !== undefined && event.generation !== next.generation) return ignored(state, 'stale-stream-start')
      if (getItemIndex(next.items, event.messageId) < 0) return ignored(state, 'unknown-stream-item')
      next.streamingMessageId = event.messageId
      return { state: next, effects, ignored: false }
    case 'stream-chunk':
      if (event.generation !== next.generation || event.messageId !== next.streamingMessageId) {
        return ignored(state, 'stale-stream-chunk')
      }
      {
        const anchor = next.followMode === 'paused' && event.patch.height !== undefined ? readAnchor(next.items, next.scrollTop) : null
        if (!patchItem(next, event.messageId, event.patch)) return ignored(state, 'unknown-stream-item')
        if (event.patch.height !== undefined) {
          if (next.followMode === 'following') requestBottom(next, effects, 'stream-chunk')
          else next.scrollTop = preserveAnchor(next, anchor, next.scrollTop)
        }
        return { state: next, effects, ignored: false }
      }
    case 'stream-batch':
      if (event.generation !== next.generation || event.messageId !== next.streamingMessageId) {
        return ignored(state, 'stale-stream-batch')
      }
      {
        const hasHeightChange = event.patches.some((patch) => patch.height !== undefined)
        const anchor = next.followMode === 'paused' && hasHeightChange ? readAnchor(next.items, next.scrollTop) : null
        for (const patch of event.patches) {
          if (!patchItem(next, event.messageId, patch)) return ignored(state, 'unknown-stream-item')
        }
        if (hasHeightChange) {
          if (next.followMode === 'following') requestBottom(next, effects, 'stream-chunk')
          else next.scrollTop = preserveAnchor(next, anchor, next.scrollTop)
        }
        return { state: next, effects, ignored: false }
      }
    case 'stream-stop':
      if (event.generation !== next.generation || event.messageId !== next.streamingMessageId) {
        return ignored(state, 'stale-stream-stop')
      }
      next.streamingMessageId = null
      return { state: next, effects, ignored: false }
  }
}

export function reduceBubbleListContainerScroll(state: BubbleListState, event: BubbleListContainerScrollEvent): BubbleListTransition {
  if (event.source === 'user') return reduceBubbleListState(state, { type: 'user-scroll', scrollTop: event.scrollTop })
  return reduceBubbleListState(state, {
    type: 'programmatic-scroll',
    scrollTop: event.scrollTop,
    token: event.token,
    generation: event.generation
  })
}

export class BubbleListStateMachine {
  private state: BubbleListState

  constructor(options: Parameters<typeof createBubbleListState>[0]) {
    this.state = createBubbleListState(options)
  }

  getState(): BubbleListState {
    return cloneState(this.state)
  }

  dispatch(event: BubbleListEvent): BubbleListTransition {
    const transition = reduceBubbleListState(this.state, event)
    this.state = transition.state
    return { ...transition, state: cloneState(this.state) }
  }
}
