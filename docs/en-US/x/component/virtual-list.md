---
demoUrl: /x/demo/index.html#/pages/virtual-list/index
---

# VirtualList

A high-performance fixed-height virtualized list for `uni-app x` (including Vapor mode). Each target platform uses its optimal virtualization engine rather than sacrificing native performance for strict isomorphism.

> Phase 1 focuses on **fixed-height (`item-height`)** virtual lists. Dynamic heights, inverted chat lists, pagination, and sticky headers are planned for future iterations.

## Platform Rendering & Recycling Strategy

| Platform | Underlying Container | Recycling & Virtualization | Buffer & Reuse Notes |
| --- | --- | --- | --- |
| **App (Android / iOS / HarmonyOS Vapor)** | Native `<list-view>` + `<list-item>` | Native view recycling (RecyclerView / UICollectionView / DOM2 Recycle) directly on the UI thread without JS-thread per-frame window recalculation lag | Supports stable `item-key` and `item-type` recycle pools; child components inside the slot can use `onReuse` / `onRecycle` / `useRecycleState`; preload cache is managed by the native engine while `buffer` is used for logical range calculation |
| **Web (H5 Vapor / VDOM)** | `<scroll-view direction="vertical">` | Fixed-height visible-range windowing with absolute `translateY` positioning | Works identically on both Web VDOM and Web Vapor (avoids non-virtualized Web VDOM `<list-view>` rendering all nodes and avoids per-item `ResizeObserver` overhead for fixed-height lists) |
| **WeChat Mini Program (MP-WEIXIN)** | `<scroll-view direction="vertical">` | Fixed-height visible-range windowing with a fixed-size circular scoped-slot buffer | Compatible with both WebView and Skyline renderers without non-Skyline `<list-view>` degradation or slot-renaming churn during scrolling |

## Component Types

### Basic Usage

Pass an external array via `data`, specify a fixed `item-height` and container `height`, and provide a stable business key via `item-key`.

```html
<wd-virtual-list :data="list" :item-height="64" :height="360" :buffer="5" item-key="id">
  <template #default="{ item, index }">
    <view class="list-row">
      <text>#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-virtual-list>
```

```ts
const list = Array.from({ length: 10000 }, (_, index) => ({
  id: `item-${index + 1}`,
  title: `Virtual item #${index + 1}`
}))
```

### Programmatic Scrolling & Events

Use exposed methods `scrollTo`, `scrollToIndex`, `scrollToTop`, and `scrollToBottom` for deterministic scrolling with `start`, `center`, `end`, or `nearest` alignment.

```html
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
    <view class="list-row">
      <text>#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-virtual-list>
```

```ts
import { ref } from 'vue'
import type {
  VirtualListExpose,
  VirtualListScrollPayload,
  VirtualListVisibleRange
} from '@/uni_modules/wot-ui-x/components/wd-virtual-list/types'

const listRef = ref<VirtualListExpose | null>(null)

function handleScroll(payload: VirtualListScrollPayload) {
  console.log('scrollTop:', payload.scrollTop)
}

function handleVisibleChange(range: VirtualListVisibleRange) {
  console.log('visible:', range.visibleStartIndex, range.visibleEndIndex)
}
```

### Mutations & Empty State

Updating `data` supports append, prepend, delete, reorder, and clearing. When the list shrinks below the current scroll offset, `scrollTop` is automatically clamped to prevent blank viewports.

```html
<wd-virtual-list :data="mutableList" :item-height="56" :height="240" item-key="id">
  <template #default="{ item }">
    <view class="list-row">
      <text>{{ item.title }}</text>
    </view>
  </template>
  <template #empty>
    <view class="empty-box">
      <text>No items</text>
    </view>
  </template>
</wd-virtual-list>
```

### State Isolation, Native Reuse Hooks & Overlays

- **Externalize Business State**: Whether backed by native `<list-item>` recycling on App or windowing unmounts on Web/Mini Program, store persistent state (selection, quantity, form inputs) in external `data` or state stores keyed by `item-key`.
- **App Vapor Lifecycle Hooks**: Because App Vapor renders native `<list-view>` + `<list-item>` directly, child components inside the slot can use `onReuse` / `onRecycle` to clean up transient handles (timers, media players) or `useRecycleState` for key-scoped ephemeral UI state. Use `item-type` to separate distinct row layouts into dedicated native recycle pools.
- **Overlays (Popup / Picker)**: Mount `wd-popup`, `wd-picker`, or other overlays outside `wd-virtual-list` and drive them from external selected-item state so overlays are neither clipped nor unmounted when the originating row scrolls out of view. In `wot-ui-x`, RootPortal teleports to the page root by default (see [RootPortal](./root-portal.md)).

## VirtualList Attributes

| Attribute | Description | Type | Default |
| --- | --- | --- | --- |
| data | External data array (never mutated or deep-cloned) | `any[]` | `[]` |
| item-height | Fixed item height (`number` in `px`, or `px` / `rpx` string) | `number \| string` | `44` |
| item-key | Stable key property name or resolver `(item, index) => string \| number`; falls back to index if omitted | `VirtualListItemKey` | - |
| height | Scroll container height (`number` in `px` or valid CSS height) | `number \| string` | `'100%'` |
| buffer | Extra items pre-rendered above and below the viewport (used by non-App windowing; App preload is managed by native `list-view`) | `number \| string` | `5` |
| upper-threshold | Distance in `px` from top to trigger `scrolltoupper` | `number` | `50` |
| lower-threshold | Distance in `px` from bottom to trigger `scrolltolower` | `number` | `50` |
| scroll-with-animation | Default smooth-scroll animation flag for programmatic scrolling | `boolean` | `false` |
| show-scrollbar | Whether to show the scrollbar | `boolean` | `true` |
| bounces | Whether to enable edge bounce | `boolean` | `true` |
| item-type | Native `<list-item>` recycle pool type on App (`number \| string` or resolver function) | `VirtualListItemType` | `0` |
| custom-class | External class for root node | `string` | `''` |
| custom-style | Custom inline style for root node | `string` | `''` |
| custom-item-class | External class for item wrapper | `string` | `''` |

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

## VirtualList Expose

| Method | Description | Parameters | Return |
| --- | --- | --- | --- |
| scrollTo | Scroll to a pixel offset (clamped to valid bounds) | `(offset: number, options?: VirtualListScrollOptions)` | `number` |
| scrollToIndex | Scroll to a data index with `start` / `center` / `end` / `nearest` alignment | `(index: number, options?: VirtualListScrollToIndexOptions)` | `number` |
| scrollToTop | Scroll to the top of the list | `(options?: VirtualListScrollOptions)` | `number` |
| scrollToBottom | Scroll to the bottom of the list | `(options?: VirtualListScrollOptions)` | `number` |
| getScrollOffset | Get the current vertical scroll offset (`px`) | - | `number` |
| getVisibleRange | Get the current visible and rendered range snapshot | - | `VirtualListVisibleRange` |
| resize | Re-measure container height and refresh the virtual window | - | `Promise<number>` |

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
} from '@/uni_modules/wot-ui-x/components/wd-virtual-list/types'
```
