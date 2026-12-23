# Sortable

A single-column vertical drag-and-drop sortable list built with public touch/mouse events and `transform` positioning. It supports immutable `v-model` updates, stable `item-key` identity, custom item and handle slots, long-press activation, and safe external update interruption.

> [!NOTE]
> Phase 1 focuses on single-column vertical lists with fixed item heights (`item-height` + `gap`). Dynamic heights, multi-column grids, cross-list dragging, and page-level auto-scrolling are deferred to future iterations. On mini-programs, due to `uni-mp-vue` index-based scoped-slot and `setData` diffing, keep per-item state in `modelValue` rather than unkeyed local child state.

## Basic Usage

Bind list items with `v-model` and provide a stable `item-key` (defaults to `'id'`). The component never mutates the input array in place and only emits `update:modelValue` and `change` when a drag finishes with a real index change.

```html
<wd-sortable
  v-model="list"
  item-key="id"
  :item-height="52"
  :gap="8"
  @change="handleChange"
/>
```

```ts
import { ref } from 'vue'
import type { SortableChangePayload } from '@/uni_modules/wot-ui'

const list = ref([
  { id: 'task-1', label: '01 · Spec Review' },
  { id: 'task-2', label: '02 · Prototype' },
  { id: 'task-3', label: '03 · Cross-Platform' },
  { id: 'task-4', label: '04 · Verification' }
])

function handleChange(payload: SortableChangePayload) {
  console.log(payload.oldIndex, payload.newIndex, payload.list)
}
```

## Drag Handle & Custom Slots

Enable `handle` so dragging only starts from the handle region while keeping item body clicks and page scrolling unobstructed. Customize rows and handles via `#item` and `#handle` slots.

```html
<wd-sortable v-model="list" item-key="id" :item-height="60" :gap="8" handle>
  <template #item="{ item, visualIndex, dragging }">
    <view class="row">
      <text>{{ visualIndex + 1 }}. {{ item.label }}</text>
      <text v-if="dragging">Dragging</text>
    </view>
  </template>
  <template #handle>
    <text>≡</text>
  </template>
</wd-sortable>
```

> [!TIP]
> On scrollable Mini Program pages, `handle` mode is recommended because the handle captures touchmove to lock scrolling while the rest of each row scrolls naturally.

## Long-Press Activation

Enable `longpress` to require holding an item for `longpress-delay` (default `300ms`) before dragging starts. Moving before the timer fires cancels long-press immediately so normal page scrolling and taps remain smooth.

```html
<wd-sortable v-model="list" item-key="id" :item-height="52" :gap="8" longpress :longpress-delay="260" />
```

## Disabled State & Cancellation

- Set `disabled` to disable dragging without blocking vertical page scrolling. Toggling `disabled` to `true` mid-drag immediately cancels the drag and emits `cancel({ reason: 'disabled' })`.
- If `v-model` changes externally during an active drag such that list length, order, resolved `item-key`, or item object references change, the component cancels the drag with `reason: 'external-update'` and never emits stale order data. Replacing only the outer array wrapper while preserving the exact same item references and order keeps the drag active.
- Call `cancel()` on the component instance to cancel an active drag programmatically. On H5/Web, pressing `Escape` cancels an active mouse drag, and focused items (or handles in `handle` mode) support `ArrowUp` / `ArrowDown` keyboard reordering.

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| model-value / v-model | Controlled list data (never mutated in place) | `SortableItem[]` | `[]` |
| item-key | Field name or extractor function for stable item keys | `string \| ((item: SortableItem, index: number) => string \| number)` | `'id'` |
| item-height | Fixed item height in `px` | `number` | `56` |
| gap | Vertical gap between items in `px` | `number` | `0` |
| handle | Whether dragging is restricted to the drag handle | `boolean` | `false` |
| longpress | Whether long-press is required before dragging | `boolean` | `false` |
| longpress-delay | Long-press activation delay in `ms` | `number` | `300` |
| disabled | Whether drag sorting is disabled | `boolean` | `false` |
| animation-duration | Displacement transition duration in `ms` (`0` disables transitions) | `number` | `200` |
| z-index | `z-index` applied to the active dragged item | `number` | `10` |
| vibrate | Whether to trigger short haptic feedback when drag activates | `boolean` | `false` |
| custom-class | Custom root class name | `string` | `''` |
| custom-style | Custom root inline style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted with a new array only when reorder completes and order changed | `SortableItem[]` |
| change | Emitted only when reorder completes and order changed | `{ list, oldIndex, newIndex, item, key }` |
| drag-start | Emitted when drag mode activates | `{ index, item, key }` |
| drag-move | Emitted while dragging | `{ oldIndex, newIndex, offsetY, item, key }` |
| drag-end | Emitted when drag finishes (changed, unchanged, or canceled) | `{ oldIndex, newIndex, changed, canceled, item, key }` |
| cancel | Emitted when drag is canceled or interrupted | `{ reason, index, item, key }` |
| item-click | Emitted when an item is clicked (suppressed immediately after a drag) | `{ item, index, key }` |

## Slots

| Name | Description | Scope |
| --- | --- | --- |
| item | Custom item content | `{ item, index, visualIndex, dragging, disabled }` |
| handle | Custom drag handle content (requires `handle`) | `{ item, index, visualIndex, dragging, disabled }` |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| cancel | Cancel an in-progress drag and restore positions | `-` |
