import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import WdSortable from '@/uni_modules/wot-ui/components/wd-sortable/wd-sortable.vue'
import {
  clampSortableDragY,
  createSortableSnapshot,
  isSortableSnapshotChanged,
  normalizeSortableDuration,
  normalizeSortableGap,
  normalizeSortableItemHeight,
  reorderSortableList,
  resolveSortableContainerHeight,
  resolveSortableEntries,
  resolveSortableItemLabel,
  resolveSortableItemY,
  resolveSortableStep,
  resolveSortableTargetIndex,
  resolveSortableVisualIndex
} from '@/uni_modules/wot-ui/components/wd-sortable/engine'

interface TestItem {
  id: string
  label: string
}

function makeItems(): TestItem[] {
  return [
    { id: 'a', label: 'Item A' },
    { id: 'b', label: 'Item B' },
    { id: 'c', label: 'Item C' },
    { id: 'd', label: 'Item D' }
  ]
}

function touchPayload(y: number, x = 20, count = 1) {
  const touches = Array.from({ length: count }, (_, idx) => ({
    clientX: x + idx * 10,
    clientY: y + idx * 10
  }))
  return {
    touches,
    changedTouches: touches,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn()
  }
}

describe('wd-sortable pure engine', () => {
  test('normalizes dimensions, step, and container height', () => {
    expect(normalizeSortableItemHeight(64)).toBe(64)
    expect(normalizeSortableItemHeight(0)).toBe(56)
    expect(normalizeSortableItemHeight(-10)).toBe(56)
    expect(normalizeSortableItemHeight(Number.NaN)).toBe(56)

    expect(normalizeSortableGap(8)).toBe(8)
    expect(normalizeSortableGap(-5)).toBe(0)
    expect(normalizeSortableDuration(150, 200)).toBe(150)
    expect(normalizeSortableDuration(-1, 200)).toBe(200)

    expect(resolveSortableStep(50, 10)).toBe(60)
    expect(resolveSortableContainerHeight(0, 50, 10)).toBe(0)
    expect(resolveSortableContainerHeight(1, 50, 10)).toBe(50)
    expect(resolveSortableContainerHeight(4, 50, 10)).toBe(230)
  })

  test('resolves stable keys including function extractors, fallbacks, and collision-free deduplication', () => {
    const entries = resolveSortableEntries(
      [
        { id: 'dup', title: 'First' },
        { id: 'dup', title: 'Second' },
        { id: 'dup__dup_1', title: 'Lookalike' },
        { id: 1, title: 'Numeric' },
        { title: 'Missing' }
      ],
      'id'
    )
    expect(entries.map((e) => e.rawKey)).toEqual(['dup', 'dup', 'dup__dup_1', 1, '__sortable_index_4'])
    expect(new Set(entries.map((e) => e.renderKey)).size).toBe(5)

    const customEntries = resolveSortableEntries([{ code: 'x1' }, { code: 'x2' }], (item) => `k_${item.code}`)
    expect(customEntries.map((e) => e.rawKey)).toEqual(['k_x1', 'k_x2'])
    expect(resolveSortableItemLabel({ title: 'Hello' }, '1')).toBe('Hello')
    expect(resolveSortableItemLabel({}, 'fallback-key')).toBe('fallback-key')
  })

  test('reorders immutably without mutating original array', () => {
    const original = makeItems()
    const snapshot = original.slice()
    const reordered = reorderSortableList(original, 0, 2)

    expect(reordered).not.toBe(original)
    expect(original).toEqual(snapshot)
    expect(reordered.map((item) => item.id)).toEqual(['b', 'c', 'a', 'd'])

    expect(reorderSortableList(original, 1, 1).map((item) => item.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(reorderSortableList(original, -1, 2).map((item) => item.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(reorderSortableList(original, 0, 99).map((item) => item.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  test('clamps bounds, resolves fast multi-slot drag targets, and maps visual slots cleanly', () => {
    // 4 items, height 50, gap 10 => step 60, maxY 180
    expect(clampSortableDragY(0, -100, 4, 50, 10)).toBe(0)
    expect(clampSortableDragY(0, 500, 4, 50, 10)).toBe(180)
    expect(clampSortableDragY(1, 120, 4, 50, 10)).toBe(180)

    expect(resolveSortableTargetIndex(0, 4, 50, 10)).toBe(0)
    expect(resolveSortableTargetIndex(175, 4, 50, 10)).toBe(3)
    expect(resolveSortableTargetIndex(999, 4, 50, 10)).toBe(3)

    // Dragging index 0 down to target 2
    expect(resolveSortableVisualIndex(0, 0, 2)).toBe(2)
    expect(resolveSortableVisualIndex(1, 0, 2)).toBe(0)
    expect(resolveSortableVisualIndex(2, 0, 2)).toBe(1)
    expect(resolveSortableVisualIndex(3, 0, 2)).toBe(3)

    // Dragging index 3 up to target 1
    expect(resolveSortableVisualIndex(0, 3, 1)).toBe(0)
    expect(resolveSortableVisualIndex(1, 3, 1)).toBe(2)
    expect(resolveSortableVisualIndex(2, 3, 1)).toBe(3)
    expect(resolveSortableVisualIndex(3, 3, 1)).toBe(1)

    expect(resolveSortableItemY(0, 0, 2, 125, 50, 10)).toBe(125)
    expect(resolveSortableItemY(1, 0, 2, 125, 50, 10)).toBe(0)
  })

  test('detects external snapshot mutations reliably', () => {
    const list = makeItems()
    const entries = resolveSortableEntries(list, 'id')
    const snap = createSortableSnapshot(entries)

    expect(isSortableSnapshotChanged(snap, resolveSortableEntries(list.slice(), 'id'))).toBe(false)
    expect(isSortableSnapshotChanged(snap, resolveSortableEntries([...list, { id: 'e', label: 'E' }], 'id'))).toBe(true)
    const replaced = list.slice()
    replaced[1] = { id: 'b', label: 'Replaced B' }
    expect(isSortableSnapshotChanged(snap, resolveSortableEntries(replaced, 'id'))).toBe(true)
  })
})

describe('WdSortable component', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('renders container height and items, and reorders on touch drag without mutating modelValue', async () => {
    const list = makeItems()
    const originalCopy = list.slice()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemKey: 'id',
        itemHeight: 50,
        gap: 10
      }
    })

    expect(wrapper.attributes('style')).toMatch(/height:\s*230px/)
    const items = wrapper.findAll('.wd-sortable__item')
    expect(items).toHaveLength(4)

    await items[0].trigger('touchstart', touchPayload(10))
    await items[0].trigger('touchmove', touchPayload(135))
    expect(wrapper.emitted('drag-start')?.[0]?.[0]).toEqual({ index: 0, item: list[0], key: 'a' })
    expect(wrapper.emitted('drag-move')?.[0]?.[0]).toMatchObject({ oldIndex: 0, newIndex: 2, key: 'a' })

    await items[0].trigger('touchend')

    // Original array untouched
    expect(list).toEqual(originalCopy)

    const updated = wrapper.emitted('update:modelValue')?.[0]?.[0] as TestItem[]
    expect(updated.map((item) => item.id)).toEqual(['b', 'c', 'a', 'd'])
    expect(wrapper.emitted('change')?.[0]?.[0]).toEqual({
      list: updated,
      oldIndex: 0,
      newIndex: 2,
      item: list[0],
      key: 'a'
    })
    expect(wrapper.emitted('drag-end')?.[0]?.[0]).toEqual({
      oldIndex: 0,
      newIndex: 2,
      changed: true,
      canceled: false,
      item: list[0],
      key: 'a'
    })
  })

  test('does not emit update:modelValue or change when dropped at same index', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(20))
    await item0.trigger('touchmove', touchPayload(35))
    await item0.trigger('touchend')

    expect(wrapper.emitted('drag-start')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('drag-end')?.[0]?.[0]).toMatchObject({
      oldIndex: 0,
      newIndex: 0,
      changed: false,
      canceled: false
    })
  })

  test('supports handle-only dragging with custom #item and #handle slots without blocking body click', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60,
        handle: true
      },
      slots: {
        item: ({ item }: any) => h('span', { class: 'custom-item' }, item.label),
        handle: () => h('span', { class: 'custom-handle' }, 'DRAG')
      }
    })

    expect(wrapper.findAll('.custom-item')).toHaveLength(4)
    expect(wrapper.findAll('.custom-handle')).toHaveLength(4)

    // Dragging item body must NOT start drag
    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(140))
    await item0.trigger('touchend')
    expect(wrapper.emitted('drag-start')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()

    // Clicking item body still emits item-click
    await item0.trigger('click')
    expect(wrapper.emitted('item-click')?.[0]?.[0]).toMatchObject({ index: 0, key: 'a' })

    // Dragging handle reorders
    const handle0 = wrapper.findAll('.wd-sortable__handle')[0]
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    await handle0.trigger('touchend')
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ oldIndex: 0, newIndex: 2, key: 'a' })
  })

  test('longpress cancels on scroll movement before delay and drags after delay', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60,
        longpress: true,
        longpressDelay: 250
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]

    // Swiping quickly before delay -> cancels longpress so scrolling works
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(40))
    vi.advanceTimersByTime(300)
    await item0.trigger('touchend')
    expect(wrapper.emitted('drag-start')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()

    // Normal quick tap emits item-click
    await item0.trigger('touchstart', touchPayload(10))
    vi.advanceTimersByTime(50)
    await item0.trigger('touchend')
    await item0.trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(1)

    // Holding past delay enters drag and reorders
    await item0.trigger('touchstart', touchPayload(10))
    vi.advanceTimersByTime(260)
    await nextTick()
    expect(wrapper.emitted('drag-start')).toHaveLength(1)
    await item0.trigger('touchmove', touchPayload(195))
    await item0.trigger('touchend')
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ oldIndex: 0, newIndex: 3, key: 'a' })

    // Synthetic click right after drag is suppressed
    await item0.trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(1)
  })

  test('ignores horizontal swipes to avoid conflict with horizontal gestures', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(20, 20))
    await item0.trigger('touchmove', touchPayload(24, 60))
    await item0.trigger('touchmove', touchPayload(160, 60))
    await item0.trigger('touchend')
    expect(wrapper.emitted('drag-start')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  test('handles disabled, touchcancel, multitouch, and programmatic cancel cleanly', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60,
        disabled: true
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(140))
    await item0.trigger('touchend')
    expect(wrapper.emitted('drag-start')).toBeUndefined()

    // Enable and start drag, then disable mid-drag
    await wrapper.setProps({ disabled: false })
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(80))
    await wrapper.setProps({ disabled: true })
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'disabled', index: 0, key: 'a' })
    expect(wrapper.emitted('change')).toBeUndefined()

    // Re-enable and test touchcancel
    await wrapper.setProps({ disabled: false })
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(80))
    await item0.trigger('touchcancel')
    expect(wrapper.emitted('cancel')?.[1]?.[0]).toMatchObject({ reason: 'touchcancel', index: 0, key: 'a' })

    // Test multitouch cancel
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(80))
    await item0.trigger('touchmove', touchPayload(90, 20, 2))
    expect(wrapper.emitted('cancel')?.[2]?.[0]).toMatchObject({ reason: 'multitouch', index: 0, key: 'a' })

    // Test programmatic cancel()
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(80))
    ;(wrapper.vm as any).cancel()
    expect(wrapper.emitted('cancel')?.[3]?.[0]).toMatchObject({ reason: 'manual', index: 0, key: 'a' })
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  test('interrupts active drag cleanly when external modelValue updates mid-drag', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(130))
    expect(wrapper.emitted('drag-start')).toHaveLength(1)

    // External list update mid-drag
    await wrapper.setProps({
      modelValue: [{ id: 'z', label: 'External Z' }, ...list]
    })

    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'external-update', index: 0, key: 'a' })
    expect(wrapper.emitted('drag-end')?.[0]?.[0]).toMatchObject({ changed: false, canceled: true })

    // Finishing the stale touch must NOT emit stale change
    await item0.trigger('touchend')
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  test.skipIf(Boolean(process.env.UNI_PLATFORM?.startsWith('mp-')))('preserves child component state across reorder via stable itemKey', async () => {
    const StatefulRow = defineComponent({
      name: 'StatefulRow',
      props: { id: { type: String, required: true } },
      setup(props) {
        const clicks = ref(0)
        return () =>
          h(
            'button',
            {
              class: `row-btn-${props.id}`,
              onClick: (e: MouseEvent) => {
                e.stopPropagation()
                clicks.value += 1
              }
            },
            `${props.id}:${clicks.value}`
          )
      }
    })

    const Host = defineComponent({
      setup() {
        const items = ref(makeItems())
        return () =>
          h(
            WdSortable,
            {
              modelValue: items.value,
              'onUpdate:modelValue': (next: Record<string, any>[]) => {
                items.value = next as TestItem[]
              },
              itemKey: 'id',
              itemHeight: 60
            },
            {
              item: ({ item }: any) => h(StatefulRow, { id: item.id })
            }
          )
      }
    })

    const wrapper = mount(Host)
    await wrapper.find('.row-btn-a').trigger('click')
    await wrapper.find('.row-btn-a').trigger('click')
    expect(wrapper.find('.row-btn-a').text()).toBe('a:2')

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(130))
    await item0.trigger('touchend')
    await nextTick()

    // Item A moved to index 2 while keeping its local state (clicks === 2)
    expect(wrapper.findAll('.wd-sortable__item')[2].find('.row-btn-a').text()).toBe('a:2')
  })

  test('touch handle drag does not swallow an immediate body click without a preceding touchstart', async () => {
    const items = ref(makeItems())
    const clicks: string[] = []
    const Host = defineComponent({
      setup() {
        return () =>
          h(WdSortable, {
            modelValue: items.value,
            'onUpdate:modelValue': (next: Record<string, any>[]) => {
              items.value = next as TestItem[]
            },
            itemKey: 'id',
            itemHeight: 60,
            handle: true,
            onItemClick: (payload: { key: string | number }) => {
              clicks.push(String(payload.key))
            }
          })
      }
    })

    const wrapper = mount(Host)
    const handle0 = wrapper.findAll('.wd-sortable__handle')[0]
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(135))
    await handle0.trigger('touchend')
    await nextTick()

    // Reorder committed and no stale is-dragging class remains
    expect(items.value.map((i) => i.id)).toEqual(['b', 'c', 'a', 'd'])
    expect(wrapper.findAll('.wd-sortable__item.is-dragging')).toHaveLength(0)

    // Immediate synthetic tap/click on item body (e.g. WeChat Element.tap or fast human tap within <400ms)
    await wrapper.findAll('.wd-sortable__item')[0].trigger('click')
    expect(clicks).toEqual(['b'])

    // External reset back to original order clears transforms cleanly
    items.value = makeItems()
    await nextTick()
    const resetItems = wrapper.findAll('.wd-sortable__item')
    expect(resetItems.map((el) => el.attributes('data-sortable-key'))).toEqual(['a', 'b', 'c', 'd'])
    expect(resetItems.map((el) => el.attributes('data-sortable-index'))).toEqual(['0', '1', '2', '3'])
    expect(resetItems[0].attributes('style')).toContain('translate3d(0, 0px, 0)')
  })

  test.skipIf(process.env.UNI_PLATFORM !== 'h5')('supports H5 mouse drag and Escape cancellation', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('mousedown', { clientX: 20, clientY: 10, button: 0 })
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 20, clientY: 130 }))
    await nextTick()
    expect(wrapper.emitted('drag-start')).toHaveLength(1)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'escape', index: 0, key: 'a' })
    expect(wrapper.emitted('change')).toBeUndefined()

    // Complete mouse drag
    await item0.trigger('mousedown', { clientX: 20, clientY: 10, button: 0 })
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 20, clientY: 130 }))
    window.dispatchEvent(new MouseEvent('mouseup', { clientX: 20, clientY: 130 }))
    await nextTick()
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ oldIndex: 0, newIndex: 2, key: 'a' })
  })

  test('does not emit drag-move if drag-start handler synchronously cancels drag', async () => {
    const list = makeItems()
    let instanceRef: any = null
    const Host = defineComponent({
      setup() {
        return () =>
          h(WdSortable, {
            ref: (el: any) => {
              instanceRef = el
            },
            modelValue: list,
            itemHeight: 60,
            onDragStart: () => {
              instanceRef?.cancel()
            }
          })
      }
    })

    const wrapper = mount(Host)
    const sortable = wrapper.findComponent(WdSortable)
    const item0 = wrapper.findAll('.wd-sortable__item')[0]

    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(135))
    await item0.trigger('touchend')

    expect(sortable.emitted('drag-start')).toHaveLength(1)
    expect(sortable.emitted('drag-move')).toBeUndefined()
    expect(sortable.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'manual', index: 0, key: 'a' })
    expect(sortable.emitted('change')).toBeUndefined()
  })

  test('handle mode: multitouch on body cancels active handle drag, and body click works immediately after handle drag', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60,
        handle: true
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    const handle0 = wrapper.findAll('.wd-sortable__handle')[0]

    // Second finger touches item body while finger 1 drags handle -> must cancel
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    await item0.trigger('touchstart', touchPayload(40, 30, 2))
    await handle0.trigger('touchend')
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'multitouch', index: 0, key: 'a' })
    expect(wrapper.emitted('change')).toBeUndefined()

    // Complete handle drag, then click item body -> must NOT be swallowed by stale ignoreClick
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    await handle0.trigger('touchend')
    await handle0.trigger('click')
    expect(wrapper.emitted('change')).toHaveLength(1)

    await item0.trigger('touchstart', touchPayload(20))
    await item0.trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(1)
  })

  test('disabled removes scroll-blocking draggable classes and exposes ARIA + keyboard reordering when enabled', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60,
        disabled: true
      }
    })

    expect(wrapper.attributes('role')).toBe('list')
    expect(wrapper.attributes('aria-disabled')).toBe('true')
    const disabledItem0 = wrapper.findAll('.wd-sortable__item')[0]
    expect(disabledItem0.attributes('role')).toBe('listitem')
    expect(disabledItem0.classes()).not.toContain('is-draggable')

    // Keyboard ArrowDown ignored when disabled
    await disabledItem0.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('change')).toBeUndefined()

    // Enable -> gains is-draggable & supports ArrowDown reorder
    await wrapper.setProps({ disabled: false })
    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    expect(item0.classes()).toContain('is-draggable')
    await item0.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ oldIndex: 0, newIndex: 1, key: 'a' })

    // Handle disabled class when handle=true & disabled=true
    await wrapper.setProps({ handle: true, disabled: true })
    expect(wrapper.findAll('.wd-sortable__handle')[0].classes()).toContain('is-disabled')
  })

  test('shallow copy of modelValue with identical items preserves drag while external reorder cancels it', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(130))

    // Shallow array copy with identical references and order -> drag continues
    await wrapper.setProps({ modelValue: list.slice() })
    expect(wrapper.emitted('cancel')).toBeUndefined()

    // External reorder of same references -> cancels drag
    await wrapper.setProps({ modelValue: [list[1], list[0], list[2], list[3]] })
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'external-update', index: 0, key: 'a' })
  })

  test('ignores ArrowUp/ArrowDown keyboard events originating from nested editable controls in item slot', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60
      },
      slots: {
        item: ({ item }: any) => h('textarea', { class: `editor-${item.id}`, value: item.label })
      }
    })

    const textarea = wrapper.find('.editor-a')
    await textarea.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    // Focusing the item itself still reorders cleanly
    await wrapper.findAll('.wd-sortable__item')[0].trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ oldIndex: 0, newIndex: 1, key: 'a' })
  })

  test('schedules ignoreClick cleanup after mid-drag handle switch without breaking handle-drag clicks', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60,
        handle: false
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]

    // Begin touch drag in whole-item mode (sets ignoreClick = true), then switch to handle mode mid-drag
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(130))
    expect(wrapper.emitted('drag-start')).toHaveLength(1)

    await wrapper.setProps({ handle: true })
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'manual', index: 0, key: 'a' })
    expect(wrapper.emitted('drag-end')?.[0]?.[0]).toMatchObject({
      oldIndex: 0,
      newIndex: 0,
      changed: false,
      canceled: true,
      key: 'a'
    })

    // After the 400ms synthetic-click guard elapses, a standalone click (no prior pointer event) must not be swallowed
    vi.advanceTimersByTime(450)
    await wrapper.findAll('.wd-sortable__item')[0].trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(1)
    expect(wrapper.emitted('item-click')?.[0]?.[0]).toMatchObject({ key: 'a', index: 0 })

    // Immediate synthetic click right after a mid-drag switch is still suppressed within the 400ms window
    await wrapper.setProps({ handle: false })
    await wrapper.findAll('.wd-sortable__item')[0].trigger('touchstart', touchPayload(10))
    await wrapper.findAll('.wd-sortable__item')[0].trigger('touchmove', touchPayload(130))
    await wrapper.setProps({ handle: true })
    await wrapper.findAll('.wd-sortable__item')[0].trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(1)

    // Touch handle drag still does not swallow an immediate body click
    const handle0 = wrapper.findAll('.wd-sortable__handle')[0]
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    await handle0.trigger('touchend')
    await wrapper.findAll('.wd-sortable__item')[0].trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(2)
  })
})
