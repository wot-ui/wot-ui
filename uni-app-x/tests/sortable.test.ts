import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { Fragment, createCommentVNode, defineComponent, h, nextTick, ref } from 'vue'
import WdSortable from '../uni_modules/wot-ui-x/components/wd-sortable/wd-sortable.vue'
import {
  clampSortableDragY,
  createSortableSnapshot,
  isSortableSnapshotChanged,
  normalizeSortableGap,
  normalizeSortableItemHeight,
  reorderSortableList,
  resolveSortableContainerHeight,
  resolveSortableEntries,
  resolveSortableTargetIndex,
  resolveSortableVisualIndex
} from '../uni_modules/wot-ui-x/components/wd-sortable/engine'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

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

describe('wd-sortable (uni-app-x) engine', () => {
  it('computes fixed heights, bounds, fast targets, and immutable reorders', () => {
    expect(normalizeSortableItemHeight(-1)).toBe(56)
    expect(normalizeSortableGap(-5)).toBe(0)
    expect(resolveSortableContainerHeight(4, 50, 8)).toBe(224)
    expect(clampSortableDragY(0, 999, 4, 50, 8)).toBe(174)
    expect(clampSortableDragY(2, -999, 4, 50, 8)).toBe(0)
    expect(resolveSortableTargetIndex(174, 4, 50, 8)).toBe(3)
    expect(resolveSortableVisualIndex(1, 0, 2)).toBe(0)

    const items = makeItems()
    const copy = items.slice()
    const next = reorderSortableList(items, 3, 1)
    expect(items).toEqual(copy)
    expect(next.map((item) => item.id)).toEqual(['a', 'd', 'b', 'c'])

    const entries = resolveSortableEntries([{ id: 'x' }, { id: 'x' }, { id: 'x__dup_1' }], 'id')
    expect(new Set(entries.map((entry) => entry.renderKey)).size).toBe(3)
    const snap = createSortableSnapshot(entries)
    expect(isSortableSnapshotChanged(snap, resolveSortableEntries([{ id: 'x' }], 'id'))).toBe(true)
  })
})

describe('WdSortable (uni-app-x) component', () => {
  beforeEach(() => {
    pageHooks.hide.length = 0
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('reorders via touch without mutating modelValue and emits change only when index changes', async () => {
    const list = makeItems()
    const snapshot = list.slice()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemKey: 'id',
        itemHeight: 50,
        gap: 10
      }
    })

    expect(wrapper.attributes('style')).toMatch(/height:\s*230px/)
    const item0 = wrapper.findAll('.wd-sortable__item')[0]

    // Drop without changing index
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(25))
    await item0.trigger('touchend')
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    // Drag from 0 to 2
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(135))
    await item0.trigger('touchend')

    expect(list).toEqual(snapshot)
    const next = wrapper.emitted('update:modelValue')?.[0]?.[0] as TestItem[]
    expect(next.map((item) => item.id)).toEqual(['b', 'c', 'a', 'd'])
    await wrapper.setProps({ modelValue: next })
    expect(wrapper.findAll('.wd-sortable__label').map((node) => node.text())).toEqual(['Item B', 'Item C', 'Item A', 'Item D'])
    await wrapper.setProps({ modelValue: list })
    expect(wrapper.findAll('.wd-sortable__label').map((node) => node.text())).toEqual(['Item A', 'Item B', 'Item C', 'Item D'])
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({
      oldIndex: 0,
      newIndex: 2,
      key: 'a'
    })
  })

  it('supports handle mode, longpress mode, disabled, cancel, onHide, and external update interruption', async () => {
    const list = makeItems()
    const wrapper = mount(WdSortable, {
      props: {
        modelValue: list,
        itemHeight: 60,
        handle: true
      }
    })

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(150))
    await item0.trigger('touchend')
    expect(wrapper.emitted('change')).toBeUndefined()

    const handle0 = wrapper.findAll('.wd-sortable__handle')[0]
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    // onHide cancels cleanly
    for (const cb of pageHooks.hide) cb()
    await nextTick()
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'manual', index: 0, key: 'a' })
    expect(wrapper.emitted('change')).toBeUndefined()

    // Switch to longpress mode
    await wrapper.setProps({ handle: false, longpress: true, longpressDelay: 200 })
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(30))
    vi.advanceTimersByTime(250)
    await item0.trigger('touchend')
    expect(wrapper.emitted('drag-start')).toHaveLength(1) // only the handle drag before

    // Hold past longpressDelay then trigger external update
    await item0.trigger('touchstart', touchPayload(10))
    vi.advanceTimersByTime(220)
    await nextTick()
    await wrapper.setProps({ modelValue: [{ id: 'ext', label: 'Ext' }, ...list] })
    expect(wrapper.emitted('cancel')?.[1]?.[0]).toMatchObject({ reason: 'external-update', index: 0, key: 'a' })

    // Disabled prevents drag
    await wrapper.setProps({ disabled: true, longpress: false })
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(140))
    await item0.trigger('touchend')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('preserves child slot state across reorders on non-MP runtimes and aligns slot keys cleanly on MP', async () => {
    const isMp = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin').startsWith('mp-')
    const Stateful = defineComponent({
      props: { id: { type: String, required: true } },
      setup(props) {
        const count = ref(0)
        return () =>
          h(
            'button',
            {
              class: `x-btn-${props.id}`,
              onClick: (e: MouseEvent) => {
                e.stopPropagation()
                count.value += 1
              }
            },
            `${props.id}:${count.value}`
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
              item: ({ item }: any) => h(Stateful, { id: item.id })
            }
          )
      }
    })

    const wrapper = mount(Host)
    await wrapper.find('.x-btn-a').trigger('click')
    expect(wrapper.find('.x-btn-a').text()).toBe('a:1')

    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(130))
    await item0.trigger('touchend')
    await nextTick()

    expect(wrapper.find('.wd-sortable__label').exists()).toBe(false)
    const reorderedItems = wrapper.findAll('.wd-sortable__item')
    expect(reorderedItems.map((el) => el.attributes('data-sortable-key'))).toEqual(['b', 'c', 'a', 'd'])
    expect(reorderedItems.map((el) => el.attributes('data-sortable-index'))).toEqual(['0', '1', '2', '3'])
    expect(wrapper.findAll('.wd-sortable__item--dragging')).toHaveLength(0)
    if (!isMp) {
      // On H5 / App Vapor, Item A keeps its local child state across reorder
      expect(reorderedItems[2].find('.x-btn-a').text()).toBe('a:1')
    } else {
      // On MP, slot-index alignment guarantees clean data-sortable-key & transform with no stale dragging state
      expect(reorderedItems[2].attributes('style')).toContain('translateY(120px)')
    }
  })

  it('falls back per row when one item slot is empty and keeps mixed content aligned after reorder', async () => {
    const items = ref(makeItems())
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            WdSortable,
            {
              modelValue: items.value,
              'onUpdate:modelValue': (next: Record<string, any>[]) => {
                items.value = next as TestItem[]
              },
              itemKey: 'id',
              itemHeight: 50,
              gap: 0
            },
            {
              item: ({ item }: { item: TestItem }) =>
                item.id === 'a' ? h('text', { class: 'custom-item' }, `Custom ${item.id}`) : h(Fragment, [createCommentVNode('v-if')])
            }
          )
      }
    })

    const wrapper = mount(Host)
    const assertMixedRows = () => {
      const itemA = wrapper.find('.wd-sortable__item[data-sortable-key="a"]')
      const itemB = wrapper.find('.wd-sortable__item[data-sortable-key="b"]')
      expect(itemA.find('.custom-item').text()).toBe('Custom a')
      expect(itemA.find('.wd-sortable__label').exists()).toBe(false)
      expect(itemB.find('.custom-item').exists()).toBe(false)
      expect(itemB.find('.wd-sortable__label').text()).toBe('Item B')
    }

    assertMixedRows()
    const itemA = wrapper.find('.wd-sortable__item[data-sortable-key="a"]')
    await itemA.trigger('touchstart', touchPayload(10))
    await itemA.trigger('touchmove', touchPayload(105))
    await itemA.trigger('touchend')
    await nextTick()
    expect(items.value.map((item) => item.id)).toEqual(['b', 'c', 'a', 'd'])
    assertMixedRows()
  })

  it('guards sync cancel in drag-start, body multitouch during handle drag, stale ignoreClick, and disabled scroll classes', async () => {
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

    // Multitouch on body cancels active handle drag
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    await item0.trigger('touchstart', touchPayload(40, 30, 2))
    await handle0.trigger('touchend')
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ reason: 'multitouch', index: 0, key: 'a' })

    // Touch handle drag followed immediately by body click (even without handle click or body touchstart) still emits item-click
    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    await handle0.trigger('touchend')
    await item0.trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(1)

    await handle0.trigger('touchstart', touchPayload(10))
    await handle0.trigger('touchmove', touchPayload(130))
    await handle0.trigger('touchend')
    await handle0.trigger('click')
    await item0.trigger('touchstart', touchPayload(20))
    await item0.trigger('click')
    expect(wrapper.emitted('item-click')).toHaveLength(2)

    // Disabled state removes draggable class & marks handle disabled
    await wrapper.setProps({ disabled: true, handle: false })
    expect(wrapper.findAll('.wd-sortable__item')[0].classes()).not.toContain('wd-sortable__item--draggable')
    await wrapper.setProps({ disabled: true, handle: true })
    expect(wrapper.findAll('.wd-sortable__handle')[0].classes()).toContain('wd-sortable__handle--disabled')
  })

  it('schedules ignoreClick cleanup after mid-drag handle switch without breaking handle-drag clicks', async () => {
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

  it('keeps direct text default rows without extra wrapper components and syncs same-stack reorders', async () => {
    const isMp = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin').startsWith('mp-')
    const items = ref(makeItems())
    const Host = defineComponent({
      setup() {
        return () =>
          h(WdSortable, {
            modelValue: items.value,
            'onUpdate:modelValue': (next: Record<string, any>[]) => {
              items.value = next as TestItem[]
            },
            itemKey: 'id',
            itemHeight: 50,
            gap: 0
          })
      }
    })

    const wrapper = mount(Host)
    expect(wrapper.findAllComponents({ name: 'wd-sortable-default-item' })).toHaveLength(0)

    const contents = wrapper.findAll('.wd-sortable__content')
    expect(contents).toHaveLength(4)
    for (const content of contents) {
      expect(content.element.children).toHaveLength(1)
      const child = content.element.children[0]
      expect(child.tagName.toLowerCase()).toBe('text')
      expect(child.classList.contains('wd-sortable__label')).toBe(true)
    }

    const beforeEls = wrapper.findAll('.wd-sortable__label').map((node) => node.element)
    expect(wrapper.findAll('.wd-sortable__label').map((node) => node.text())).toEqual(['Item A', 'Item B', 'Item C', 'Item D'])

    // Same-stack controlled reorder: 0 ('a') -> 2
    const item0 = wrapper.findAll('.wd-sortable__item')[0]
    await item0.trigger('touchstart', touchPayload(10))
    await item0.trigger('touchmove', touchPayload(105))
    await item0.trigger('touchend')
    await nextTick()

    expect(items.value.map((item) => item.id)).toEqual(['b', 'c', 'a', 'd'])
    const afterEls = wrapper.findAll('.wd-sortable__label').map((node) => node.element)
    expect(wrapper.findAll('.wd-sortable__label').map((node) => node.text())).toEqual(['Item B', 'Item C', 'Item A', 'Item D'])
    const assertSameNodeIdentity = (actual: Element[], expected: Element[]) => {
      expect(actual).toHaveLength(expected.length)
      expected.forEach((node, index) => {
        expect(actual[index]).toBe(node)
      })
    }

    if (isMp) {
      assertSameNodeIdentity(afterEls, beforeEls)
    } else {
      assertSameNodeIdentity(afterEls, [beforeEls[1], beforeEls[2], beforeEls[0], beforeEls[3]])
    }

    // In-place label update with identical keys/order keeps nodes reused and updates text
    items.value = items.value.map((item) => (item.id === 'a' ? { ...item, label: 'Item A Updated' } : item))
    await nextTick()
    expect(wrapper.findAll('.wd-sortable__label').map((node) => node.text())).toEqual(['Item B', 'Item C', 'Item A Updated', 'Item D'])
    assertSameNodeIdentity(
      wrapper.findAll('.wd-sortable__label').map((node) => node.element),
      afterEls
    )

    // Empty id/label item falls back to __sortable_index_0 (engine.ts contract) and renders without throwing in both modes
    const mixedWithEmpty = [
      { id: '', label: '' },
      { id: 'b', label: 'Item B' }
    ]
    items.value = mixedWithEmpty
    await nextTick()
    expect(wrapper.findAll('.wd-sortable__label').map((node) => node.text())).toEqual(['__sortable_index_0', 'Item B'])

    const CustomHost = defineComponent({
      setup() {
        return () =>
          h(
            WdSortable,
            {
              modelValue: mixedWithEmpty,
              itemKey: 'id',
              itemHeight: 50,
              gap: 0
            },
            {
              item: ({ item }: { item: TestItem }) =>
                item.id === 'b' ? h('text', { class: 'custom-row' }, `Custom ${item.label}`) : h(Fragment, [createCommentVNode('v-if')])
            }
          )
      }
    })
    const customWrapper = mount(CustomHost)
    expect(customWrapper.find('.wd-sortable__item[data-sortable-key="b"] .custom-row').text()).toBe('Custom Item B')
    expect(customWrapper.find('.wd-sortable__item[data-sortable-key="__sortable_index_0"] .wd-sortable__label').text()).toBe('__sortable_index_0')
  })

  it('guards MP-Alipay boolean slot fallback against empty labels and self-matching CSS', () => {
    // Note: Vitest/jsdom uses Vue 3's renderSlot (function-only slots), which differs from the real
    // uni-mp-alipay boolean slots.item runtime (slots.item === true) and mini-program CSS engine.
    // Guard the Alipay fallback condition and :has() selector directly against the SFC source.
    const source = readFileSync(resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-sortable/wd-sortable.vue'), 'utf8')
    expect(source).not.toContain('SortableDefaultItem')
    expect(source).not.toContain('sortable-default-item')
    expect(source).toMatch(/typeof slots\.item === 'boolean' && resolveSortableItemLabel\(entry\.item, entry\.rawKey\)\.length > 0/)
    expect(source).toContain('.wd-sortable__content:has(> :not(.wd-sortable__fallback):empty) > .wd-sortable__fallback')
    expect(source).not.toContain('.wd-sortable__content:has(> :empty)')
  })
})
