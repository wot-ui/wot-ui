# VirtualList

A high-performance virtualized list for rendering tens of thousands of fixed-height items while keeping rendered nodes bounded to the viewport and configurable overscan buffer.

> Phase 1 focuses on **fixed-height (`item-height`)** virtual lists. Dynamic item heights, inverted chat lists, pagination helpers, and sticky headers are planned for future iterations.

## Component Types

### Basic Usage

Pass an external array via `data`, specify a fixed `item-height` and container `height`, and provide a stable business key via `item-key`. The component never mutates or deep-clones `data`.

::: code-group

```html [template]
<wd-virtual-list :data="list" :item-height="64" :height="360" :buffer="5" item-key="id">
  <template #default="{ item, index }">
    <view class="list-row">
      <text>#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-virtual-list>
```

```ts [script]
const list = Array.from({ length: 10000 }, (_, index) => ({
  id: `item-${index + 1}`,
  title: `Virtual item #${index + 1}`
}))
```

:::

### Programmatic Scrolling & Events

Use exposed methods `scrollTo`, `scrollToIndex`, `scrollToTop`, and `scrollToBottom` for deterministic positioning with `start`, `center`, `end`, or `nearest` alignment.

::: code-group

```html [template]
<view class="toolbar">
  <wd-button size="small" @click="listRef?.scrollToTop()">Top</wd-button>
  <wd-button size="small" @click="listRef?.scrollToIndex(499)">Item 500</wd-button>
  <wd-button size="small" @click="listRef?.scrollToIndex(4999, { align: 'center' })">Center 5000</wd-button>
  <wd-button size="small" @click="listRef?.scrollToBottom()">Bottom</wd-button>
</view>
<wd-virtual-list
  ref="listRef"
  :data="list"
  :item-height="64"
  :height="320"
  item-key="id"
  @scroll="handleScroll"
  @visible-change="handleVisibleChange"
>
  <template #default="{ item, index }">
    <view class="list-row">#{{ index + 1 }} {{ item.title }}</view>
  </template>
</wd-virtual-list>
```

```ts [script]
import { ref } from 'vue'
import type {
  VirtualListExpose,
  VirtualListScrollPayload,
  VirtualListVisibleRange
} from '@/uni_modules/wot-ui/components/wd-virtual-list/types'

const listRef = ref<VirtualListExpose>()

function handleScroll(payload: VirtualListScrollPayload) {
  console.log('scrollTop:', payload.scrollTop)
}

function handleVisibleChange(range: VirtualListVisibleRange) {
  console.log('visible:', range.visibleStartIndex, range.visibleEndIndex)
}
```

:::

### Mutations & Empty State

Updating `data` supports append, prepend, delete, and reorder. When the list shrinks below the current scroll offset, `scrollTop` is automatically clamped so no blank viewport occurs. When `data` is empty, the `#empty` slot is displayed.

```html
<wd-virtual-list :data="mutableList" :item-height="56" :height="240" item-key="id">
  <template #default="{ item }">
    <view class="list-row">{{ item.title }}</view>
  </template>
  <template #empty>
    <wd-empty description="No items" />
  </template>
</wd-virtual-list>
```

### Stable Keys, Stateful Children & Overlays

::: warning WeChat Mini Program Scoped Slot Reuse
On WeChat Mini Program, uni-app maps scoped slots by `v-for` index. `wd-virtual-list` uses a fixed-size circular slot buffer on WeChat to prevent slot renaming during scrolling. When rendering stateful child components inside the default slot:

1. Persist business state (selection, quantity, input values) in external `data` or state stores rather than relying solely on private component state.
2. Wrap stateful child components in a single-item keyed `v-for` (for example `<view v-for="row in [item]" :key="row.id">`) to isolate component instances by business key.
:::

::: warning Overlays (Popup / Picker) Inside Virtual Items
The scroll container and `transform: translateY(...)` positioning create a clipping boundary and containing block that affect `position: fixed` overlays:

- **Recommended**: Mount `wd-popup`, `wd-picker`, or `wd-action-sheet` **outside** `wd-virtual-list` and drive visibility from the active item state so overlays remain open even if the triggering row scrolls out of view.
- If an overlay must live inside the slot, enable `root-portal` on supported platforms (see [RootPortal](./root-portal.md)), keeping in mind that the row subtree will still unmount once scrolled outside the rendered window.
:::

### Container Resize

`height` accepts numbers (`px`), `px`, `rpx`, `%`, or `vh`. On H5, `ResizeObserver` tracks container height changes automatically; window resize events are handled via `onResize`. Call `listRef.value?.resize()` whenever an ancestor layout change (such as switching tabs) alters container dimensions.

## VirtualList Attributes

| Attribute | Description | Type | Default |
| --- | --- | --- | --- |
| data | External data array (never mutated or deep-cloned) | `any[]` | `[]` |
| item-height | Fixed item height (`number` in `px`, or `px` / `rpx` string) | <code>number &#124; string</code> | `44` |
| item-key | Stable key property name or resolver `(item, index) => string \| number`; falls back to index if omitted | `VirtualListItemKey` | - |
| height | Scroll container height (`number` in `px` or valid CSS height) | <code>number &#124; string</code> | `'100%'` |
| buffer | Extra items pre-rendered above and below the viewport (`0` supported; decimals floored; negatives clamped to `0`) | <code>number &#124; string</code> | `5` |
| upper-threshold | Distance in `px` from top to trigger `scrolltoupper` | `number` | `50` |
| lower-threshold | Distance in `px` from bottom to trigger `scrolltolower` | `number` | `50` |
| scroll-with-animation | Default smooth-scroll animation flag for programmatic scrolling | `boolean` | `false` |
| show-scrollbar | Whether to show the scrollbar | `boolean` | `true` |
| bounces | Whether to enable edge bounce | `boolean` | `true` |
| item-type | Recycle pool type identifier (for alignment with `uni-app x` App native `list-item` reuse) | `VirtualListItemType` | `0` |
| custom-class | Custom class for root node | `string` | `''` |
| custom-style | Custom inline style for root node | `string` | `''` |
| custom-item-class | Custom class for item wrapper | `string` | `''` |

## VirtualList Events

| Event | Description | Payload |
| --- | --- | --- |
| scroll | Emitted on scroll | `payload: VirtualListScrollPayload` |
| scrolltoupper | Emitted when scrolled within `upper-threshold` of top | `event: any` |
| scrolltolower | Emitted when scrolled within `lower-threshold` of bottom | `event: any` |
| visible-change | Emitted when the rendered or visible index range changes | `payload: VirtualListVisibleRange` |
| item-click | Emitted when a list item is clicked | `payload: VirtualListItemClickPayload` |

## VirtualList Slots

| Name | Description | Slot Props |
| --- | --- | --- |
| default | Item content slot | `{ item: any, index: number, itemKey: string \| number }` |
| empty | Empty state rendered when `data` is empty | - |

## VirtualList Methods

| Method | Description | Parameters | Return |
| --- | --- | --- | --- |
| scrollTo | Scroll to a pixel offset (clamped to valid bounds) | `(offset: number, options?: VirtualListScrollOptions)` | `number` |
| scrollToIndex | Scroll to a data index with `start` / `center` / `end` / `nearest` alignment | `(index: number, options?: VirtualListScrollToIndexOptions)` | `number` |
| scrollToTop | Scroll to the top of the list | `(options?: VirtualListScrollOptions)` | `number` |
| scrollToBottom | Scroll to the bottom of the list | `(options?: VirtualListScrollOptions)` | `number` |
| getScrollOffset | Get the current vertical scroll offset (`px`) | - | `number` |
| getVisibleRange | Get the current visible and rendered range snapshot | - | `VirtualListVisibleRange` |
| resize | Re-measure container height and refresh the virtual window | - | `Promise<number>` |

## CSS Variables

| Variable | Default | Description |
| --- | --- | --- |
| `--wot-virtual-list-bg` | `transparent` | Container background color |
| `--wot-virtual-list-empty-color` | `$text-secondary` | Empty state text color |
| `--wot-virtual-list-empty-font-size` | `$typography-body-size-main` | Empty state font size |
| `--wot-virtual-list-empty-padding` | `$padding-extra-loose` | Empty state padding |

## Type Definitions

```ts
import type {
  VirtualListProps,
  VirtualListExpose,
  VirtualListInstance,
  VirtualListKey,
  VirtualListItemKey,
  VirtualListItemType,
  VirtualListScrollAlign,
  VirtualListScrollOptions,
  VirtualListScrollToIndexOptions,
  VirtualListVisibleRange,
  VirtualListScrollPayload,
  VirtualListItemClickPayload
} from '@/uni_modules/wot-ui/components/wd-virtual-list/types'
```
