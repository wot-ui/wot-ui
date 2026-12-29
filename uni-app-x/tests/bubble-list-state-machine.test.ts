import { describe, expect, it } from 'vitest'
import {
  BubbleListStateMachine,
  buildBubbleListRenderRecords,
  createBubbleListContainerContract,
  createBubbleListState,
  getBottomScrollTop,
  getEffectiveViewportHeight,
  reduceBubbleListContainerScroll,
  reduceBubbleListState,
  type BubbleListItem
} from './helpers/bubble-list-state-machine'

const item = (id: string, height: number, type = 'message'): BubbleListItem => ({ id, type, height, content: id })

function scrollEffect(transition: ReturnType<typeof reduceBubbleListState>) {
  return transition.effects.find((effect) => effect.type === 'scroll')
}

describe('BubbleList state machine prototype', () => {
  it('defines separate dynamic-height contracts for scroll-view and x list-view', () => {
    expect(createBubbleListContainerContract('scroll-view-mvp')).toEqual({
      renderer: 'scroll-view-mvp',
      renderingStrategy: 'visible-window',
      nativeRecycling: false,
      visibleWindow: true,
      dynamicHeight: true,
      stableKeys: true,
      itemTypes: true,
      stableKeyField: 'id',
      itemTypeField: 'type',
      scrollEventsRequireSource: true,
      programmaticScrollRequiresToken: true
    })
    expect(createBubbleListContainerContract('x-list-view')).toMatchObject({
      renderingStrategy: 'native-recycling',
      nativeRecycling: true,
      visibleWindow: false
    })
    expect(buildBubbleListRenderRecords([item('a', 44, 'text'), item('b', 80, 'tool')])).toMatchObject([
      { stableId: 'a', itemType: 'text', height: 44 },
      { stableId: 'b', itemType: 'tool', height: 80 }
    ])
  })

  it('accounts for keyboard inset and bottom safe area without fixed row assumptions', () => {
    const items = [item('a', 120), item('b', 140), item('c', 160)]
    expect(getEffectiveViewportHeight(300, 40, 20)).toBe(240)
    expect(getBottomScrollTop(items, 300, 40, 20)).toBe(180)
    expect(createBubbleListState({ sessionId: 's1', items, viewportHeight: 300, keyboardInset: 40, safeAreaBottom: 20 }).scrollTop).toBe(180)
  })

  it('pauses following on upward user scroll and counts batches while paused', () => {
    const machine = new BubbleListStateMachine({
      sessionId: 's1',
      items: [item('a', 100), item('b', 100), item('c', 100)],
      viewportHeight: 100
    })
    const paused = machine.dispatch({ type: 'user-scroll', scrollTop: 80 })
    expect(paused.state.followMode).toBe('paused')
    expect(paused.effects).toEqual([])

    const appended = machine.dispatch({ type: 'append', items: [item('d', 120), item('e', 70)] })
    expect(appended.state.followMode).toBe('paused')
    expect(appended.state.newMessageCount).toBe(2)
    expect(appended.state.scrollTop).toBe(80)
    expect(appended.effects).toEqual([])
  })

  it('resumes when the user reaches bottom and auto-follows new content', () => {
    const machine = new BubbleListStateMachine({
      sessionId: 's1',
      items: [item('a', 100), item('b', 100), item('c', 100)],
      viewportHeight: 100
    })
    machine.dispatch({ type: 'user-scroll', scrollTop: 80 })
    machine.dispatch({ type: 'append', items: [item('d', 100)] })
    const resumed = machine.dispatch({ type: 'user-scroll', scrollTop: 300 })
    expect(resumed.state.followMode).toBe('following')
    expect(resumed.state.newMessageCount).toBe(0)

    const appended = machine.dispatch({ type: 'append', items: [item('e', 90)] })
    expect(appended.state.scrollTop).toBe(390)
    const appendedEffect = scrollEffect(appended)
    expect(appendedEffect?.type).toBe('scroll')
    if (appendedEffect?.type === 'scroll') expect(appendedEffect.command.reason).toBe('append')
  })

  it('keeps dynamic card growth pinned only while following', () => {
    const machine = new BubbleListStateMachine({
      sessionId: 's1',
      items: [item('a', 100), item('stream', 100), item('c', 100)],
      viewportHeight: 100
    })
    const followingResize = machine.dispatch({ type: 'resize-item', id: 'stream', height: 180 })
    expect(followingResize.state.scrollTop).toBe(280)
    expect(scrollEffect(followingResize)?.type).toBe('scroll')

    machine.dispatch({ type: 'user-scroll', scrollTop: 120 })
    const pausedResize = machine.dispatch({ type: 'resize-item', id: 'stream', height: 260 })
    expect(pausedResize.state.followMode).toBe('paused')
    expect(pausedResize.state.scrollTop).toBe(120)
    expect(pausedResize.effects).toEqual([])
  })

  it('coalesces a streamed markdown/tool batch into one follow command', () => {
    const machine = new BubbleListStateMachine({
      sessionId: 's1',
      items: [item('a', 100), item('stream', 100), item('c', 100)],
      viewportHeight: 100
    })
    const generation = machine.getState().generation
    machine.dispatch({ type: 'stream-start', messageId: 'stream', generation })
    const batch = machine.dispatch({
      type: 'stream-batch',
      messageId: 'stream',
      generation,
      patches: [{ content: 'markdown chunk 1' }, { content: 'tool card', height: 220 }, { content: 'image loaded', height: 280 }]
    })
    expect(batch.state.items[1].content).toBe('image loaded')
    expect(batch.state.items[1].height).toBe(280)
    expect(batch.effects.filter((effect) => effect.type === 'scroll')).toHaveLength(1)
  })

  it('preserves the paused visual anchor when a streamed card grows above it', () => {
    const machine = new BubbleListStateMachine({
      sessionId: 's1',
      items: [item('a', 100), item('stream', 100), item('c', 100), item('d', 100)],
      viewportHeight: 100
    })
    const generation = machine.getState().generation
    machine.dispatch({ type: 'user-scroll', scrollTop: 250 })
    machine.dispatch({ type: 'stream-start', messageId: 'stream', generation })
    const batch = machine.dispatch({
      type: 'stream-batch',
      messageId: 'stream',
      generation,
      patches: [{ height: 220 }]
    })
    expect(batch.state.followMode).toBe('paused')
    expect(batch.state.scrollTop).toBe(370)
    expect(batch.effects).toEqual([])
  })

  it('preserves a stable visual anchor while prepending history', () => {
    const machine = new BubbleListStateMachine({
      sessionId: 's1',
      items: [item('a', 80), item('b', 120), item('c', 160)],
      viewportHeight: 100
    })
    machine.dispatch({ type: 'user-scroll', scrollTop: 90 })
    const prepended = machine.dispatch({ type: 'prepend-history', items: [item('old', 70), item('older', 50)] })
    expect(prepended.state.followMode).toBe('paused')
    expect(prepended.state.scrollTop).toBe(210)
    expect(prepended.effects).toEqual([])
  })

  it('reorders and clears by invalidating old programmatic commands', () => {
    const initial = createBubbleListState({ sessionId: 's1', items: [item('a', 120), item('b', 120)], viewportHeight: 100 })
    const requested = reduceBubbleListState(initial, { type: 'resume-follow' })
    const command = scrollEffect(requested)
    expect(command?.type).toBe('scroll')
    if (command?.type !== 'scroll') return

    const reordered = reduceBubbleListState(requested.state, { type: 'reorder', items: [item('b', 140), item('a', 120)] })
    expect(reordered.state.generation).toBe(initial.generation + 1)
    expect(reordered.effects.some((effect) => effect.type === 'cancel-scroll' && effect.token === command.command.token)).toBe(true)
    const stale = reduceBubbleListState(reordered.state, {
      type: 'programmatic-scroll',
      scrollTop: command.command.top,
      token: command.command.token,
      generation: command.command.generation
    })
    expect(stale.ignored).toBe(true)
    expect(stale.reason).toBe('stale-programmatic-scroll')

    const cleared = reduceBubbleListState(reordered.state, { type: 'clear' })
    expect(cleared.state.items).toEqual([])
    expect(cleared.state.scrollTop).toBe(0)
  })

  it('cancels a pending follow command on user input and ignores its late callback', () => {
    const state = createBubbleListState({ sessionId: 's1', items: [item('a', 200), item('b', 200)], viewportHeight: 100 })
    const requested = reduceBubbleListState(state, { type: 'resume-follow' })
    const command = scrollEffect(requested)
    expect(command?.type).toBe('scroll')
    if (command?.type !== 'scroll') return

    const userScroll = reduceBubbleListContainerScroll(requested.state, { source: 'user', scrollTop: 40 })
    expect(userScroll.state.followMode).toBe('paused')
    expect(userScroll.effects).toEqual([
      {
        type: 'cancel-scroll',
        token: command.command.token,
        generation: command.command.generation,
        reason: 'user-interaction'
      }
    ])
    const late = reduceBubbleListContainerScroll(userScroll.state, {
      source: 'programmatic',
      scrollTop: command.command.top,
      token: command.command.token,
      generation: command.command.generation
    })
    expect(late.ignored).toBe(true)
    expect(late.state.scrollTop).toBe(40)
  })

  it('accepts only the current stream generation and active message', () => {
    const machine = new BubbleListStateMachine({ sessionId: 's1', items: [item('stream', 100)], viewportHeight: 100 })
    const generation = machine.getState().generation
    machine.dispatch({ type: 'stream-start', messageId: 'stream', generation })

    const stale = machine.dispatch({
      type: 'stream-chunk',
      messageId: 'stream',
      generation: generation - 1,
      patch: { content: 'stale', height: 400 }
    })
    expect(stale.ignored).toBe(true)
    expect(machine.getState().items[0].height).toBe(100)

    const active = machine.dispatch({
      type: 'stream-chunk',
      messageId: 'stream',
      generation,
      patch: { content: 'active', height: 240 }
    })
    expect(active.ignored).toBe(false)
    expect(active.state.items[0].height).toBe(240)
    expect(scrollEffect(active)?.type).toBe('scroll')

    machine.dispatch({ type: 'stream-stop', messageId: 'stream', generation })
    const afterStop = machine.dispatch({
      type: 'stream-chunk',
      messageId: 'stream',
      generation,
      patch: { content: 'late', height: 500 }
    })
    expect(afterStop.ignored).toBe(true)
    expect(afterStop.reason).toBe('stale-stream-chunk')
  })

  it('cancels the previous session stream and rejects its late chunk', () => {
    const machine = new BubbleListStateMachine({ sessionId: 's1', items: [item('m1', 100)], viewportHeight: 100 })
    const oldGeneration = machine.getState().generation
    machine.dispatch({ type: 'stream-start', messageId: 'm1', generation: oldGeneration })
    machine.dispatch({ type: 'session-start', sessionId: 's2', items: [item('m2', 100)] })
    const late = machine.dispatch({
      type: 'stream-chunk',
      messageId: 'm1',
      generation: oldGeneration,
      patch: { height: 500 }
    })
    expect(late.ignored).toBe(true)
    expect(machine.getState().sessionId).toBe('s2')
    expect(machine.getState().items.map((entry) => entry.id)).toEqual(['m2'])
  })

  it('uses the source marker to distinguish user scroll from programmatic commit', () => {
    const state = createBubbleListState({ sessionId: 's1', items: [item('a', 200), item('b', 200)], viewportHeight: 100 })
    const user = reduceBubbleListContainerScroll(state, { source: 'user', scrollTop: 40 })
    expect(user.state.followMode).toBe('paused')
    const requested = reduceBubbleListState(user.state, { type: 'resume-follow' })
    const command = scrollEffect(requested)
    expect(command?.type).toBe('scroll')
    if (command?.type !== 'scroll') return
    const committed = reduceBubbleListContainerScroll(requested.state, {
      source: 'programmatic',
      scrollTop: command.command.top,
      token: command.command.token,
      generation: command.command.generation
    })
    expect(committed.ignored).toBe(false)
    expect(committed.state.followMode).toBe('following')
  })

  it('recalculates follow target when keyboard and safe-area insets change', () => {
    const machine = new BubbleListStateMachine({
      sessionId: 's1',
      items: [item('a', 200), item('b', 200), item('c', 200)],
      viewportHeight: 400
    })
    const changed = machine.dispatch({ type: 'set-viewport', viewport: { keyboardInset: 80, safeAreaBottom: 20 } })
    expect(changed.state.scrollTop).toBe(300)
    expect(changed.state.keyboardInset).toBe(80)
    expect(changed.state.safeAreaBottom).toBe(20)
    expect(scrollEffect(changed)?.type).toBe('scroll')
  })

  it('rejects duplicate stable ids instead of allowing recycled state to cross items', () => {
    expect(() => createBubbleListState({ sessionId: 's1', items: [item('same', 50), item('same', 60)] })).toThrow('Duplicate BubbleList item id')
  })

  it('keeps numeric and string ids distinct and rejects duplicate append atomically', () => {
    const initial = createBubbleListState({
      sessionId: 's1',
      items: [item('1', 50), { id: 1, type: 'tool', height: 70 }],
      viewportHeight: 100
    })
    expect(() => reduceBubbleListState(initial, { type: 'append', items: [item('new', 50), item('1', 60)] })).toThrow('Duplicate BubbleList item id')
    expect(initial.items.map((entry) => entry.id)).toEqual(['1', 1])
  })

  it('cancels pending scroll when switching sessions and resets follow state', () => {
    const initial = createBubbleListState({ sessionId: 's1', items: [item('a', 200), item('b', 200)], viewportHeight: 100 })
    const requested = reduceBubbleListState(initial, { type: 'resume-follow' })
    const command = scrollEffect(requested)
    expect(command?.type).toBe('scroll')
    if (command?.type !== 'scroll') return

    const switched = reduceBubbleListState(requested.state, {
      type: 'session-start',
      sessionId: 's2',
      items: [item('fresh', 120)]
    })
    expect(switched.state.sessionId).toBe('s2')
    expect(switched.state.generation).toBe(initial.generation + 1)
    expect(switched.state.followMode).toBe('following')
    expect(switched.state.newMessageCount).toBe(0)
    expect(switched.effects[0]).toMatchObject({ type: 'cancel-scroll', token: command.command.token, reason: 'data-changed' })
    const oldCommit = reduceBubbleListState(switched.state, {
      type: 'programmatic-scroll',
      scrollTop: command.command.top,
      token: command.command.token,
      generation: command.command.generation
    })
    expect(oldCommit.ignored).toBe(true)
  })

  it('returns an invalidated state and cancels effects instead of retaining an active stream at generation exhaustion', () => {
    const max = Number.MAX_SAFE_INTEGER
    const initial = {
      ...createBubbleListState({ sessionId: 's1', items: [item('stream', 100)], viewportHeight: 100 }),
      generation: max
    }
    const active = reduceBubbleListState(initial, { type: 'stream-start', messageId: 'stream', generation: max })
    expect(active.ignored).toBe(false)
    const pending = reduceBubbleListState(active.state, { type: 'resume-follow' })
    const command = scrollEffect(pending)
    expect(command?.type).toBe('scroll')
    if (command?.type !== 'scroll') return

    const exhausted = reduceBubbleListState(pending.state, { type: 'clear' })
    expect(exhausted.ignored).toBe(true)
    expect(exhausted.reason).toBe('generation-exhausted')
    expect(exhausted.state.generation).toBe(max)
    expect(exhausted.state.generationExhausted).toBe(true)
    expect(exhausted.state.streamingMessageId).toBeNull()
    expect(exhausted.state.pendingScrollToken).toBeNull()
    expect(exhausted.state.items.map((entry) => entry.id)).toEqual(['stream'])
    expect(exhausted.effects).toEqual([{ type: 'cancel-scroll', token: command.command.token, generation: max, reason: 'data-changed' }])

    const lateChunk = reduceBubbleListState(exhausted.state, {
      type: 'stream-chunk',
      messageId: 'stream',
      generation: max,
      patch: { content: 'late', height: 400 }
    })
    expect(lateChunk.ignored).toBe(true)
    expect(lateChunk.reason).toBe('generation-exhausted')
    expect(lateChunk.state.items[0].height).toBe(100)

    const newStream = reduceBubbleListState(exhausted.state, { type: 'stream-start', messageId: 'stream', generation: max })
    const sessionSwitch = reduceBubbleListState(exhausted.state, { type: 'session-start', sessionId: 's2', items: [item('fresh', 100)] })
    expect(newStream.ignored).toBe(true)
    expect(sessionSwitch.ignored).toBe(true)
    expect(sessionSwitch.state.sessionId).toBe('s1')
  })

  it('invalidates active streaming and pending scroll when session-start reaches generation exhaustion', () => {
    const max = Number.MAX_SAFE_INTEGER
    const initial = {
      ...createBubbleListState({ sessionId: 's1', items: [item('stream', 100)], viewportHeight: 100 }),
      generation: max
    }
    const active = reduceBubbleListState(initial, { type: 'stream-start', messageId: 'stream', generation: max })
    const pending = reduceBubbleListState(active.state, { type: 'resume-follow' })
    const command = scrollEffect(pending)
    expect(command?.type).toBe('scroll')
    if (command?.type !== 'scroll') return

    const switched = reduceBubbleListState(pending.state, { type: 'session-start', sessionId: 's2', items: [item('fresh', 100)] })
    expect(switched.ignored).toBe(true)
    expect(switched.state.generationExhausted).toBe(true)
    expect(switched.state.streamingMessageId).toBeNull()
    expect(switched.state.sessionId).toBe('s1')
    expect(switched.effects).toEqual([{ type: 'cancel-scroll', token: command.command.token, generation: max, reason: 'data-changed' }])
  })

  it('rejects anonymous prepends, empty ids, and non-finite numeric ids', () => {
    const state = createBubbleListState({ sessionId: 's1', items: [item('known', 100)], viewportHeight: 100 })
    const anonymous = { type: 'message', height: 100 } as unknown as BubbleListItem
    expect(() => reduceBubbleListState(state, { type: 'prepend-history', items: [anonymous] })).toThrow(
      'BubbleList item id must be a string or number'
    )
    expect(() => reduceBubbleListState(state, { type: 'prepend-history', items: [item('  ', 100)] })).toThrow('BubbleList item id must be non-empty')
    expect(() => createBubbleListState({ sessionId: 's1', items: [item('', 100)] })).toThrow('non-empty')
    expect(() => createBubbleListState({ sessionId: 's1', items: [{ id: Number.NaN, type: 'message', height: 100 }] })).toThrow('must be finite')
    expect(state.items.map((entry) => entry.id)).toEqual(['known'])
  })
})
