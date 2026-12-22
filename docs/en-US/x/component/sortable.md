---
demoUrl: /x/demo/index.html#/pages/sortable/index
---

# Sortable

Sortable provides a single-column vertical fixed-height drag-and-drop list for uni-app x Vapor. It is built with public touch/mouse events and `transform: translateY` rather than `movable-view`, preserving compatibility with the HBuilderX 5.31+ baseline.

> [!NOTE]
> Phase 1 covers single-column vertical lists with fixed item heights (`item-height` + `gap`). Dynamic heights, multi-column grids, cross-list dragging, and page-level auto-scrolling are deferred to future iterations. Inside scrollable pages, `handle` mode is recommended. On mini-programs, keep per-item state in `modelValue` due to index-based scoped-slot and `setData` diffing.

## Basic Usage

Bind list items with `v-model` and provide a stable `item-key`. The component never mutates the input array in place and only emits `update:modelValue` and `change` when a drag finishes with an actual index change.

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
import type { SortableChangePayload } from '../../uni_modules/wot-ui-x'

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

Enable `handle` so dragging is triggered only from the handle area. Use `#item` and `#handle` slots for custom layouts, wrapping text in `<text>` with explicit color and font-size for native Vapor rendering.

```html
<wd-sortable v-model="list" item-key="id" :item-height="60" :gap="8" handle>
  <template #item="{ item, visualIndex }">
    <view class="row">
      <text class="row-text">{{ visualIndex + 1 }}. {{ item.label }}</text>
    </view>
  </template>
  <template #handle>
    <text class="handle-text">≡</text>
  </template>
</wd-sortable>
```

## Long-Press Activation

Enable `longpress` to require holding an item for `longpress-delay` milliseconds before drag activates. Moving before the timer fires cancels long-press so scrolling stays smooth.

```html
<wd-sortable v-model="list" item-key="id" :item-height="52" :gap="8" longpress :longpress-delay="260" />
```

## Disabled State, Cancellation & External Updates

- Setting `disabled` prevents dragging without blocking page scrolling; switching `disabled` to `true`, page hide (`onHide`), multi-touch, or `touchcancel` during a drag cancels cleanly and restores positions.
- If `v-model` changes externally during an active drag such that list length, order, resolved `item-key`, or item object references change, the component cancels with `reason: 'external-update'`; replacing only the outer array wrapper with the exact same item references and order keeps the drag active.
- Call `cancel()` on the component instance to abort an active drag programmatically. On Web/H5, pressing `Escape` cancels an active mouse drag.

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
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted with a new array only when reorder completes and order changed | `SortableItem[]` |
| change | Emitted only when reorder completes and order changed | `{ list, oldIndex, newIndex, item, key }` |
| drag-start | Emitted when drag mode activates | `{ index, item, key }` |
| drag-move | Emitted while dragging | `{ oldIndex, newIndex, offsetY, item, key }` |
| drag-end | Emitted when drag finishes | `{ oldIndex, newIndex, changed, canceled, item, key }` |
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
