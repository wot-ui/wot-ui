---
demoUrl: /x/demo/index.html#/pages/waterfall/index
---

# Waterfall

A multi-column masonry layout component designed for uni-app x Vapor mode. Built on a data-driven flex column model with flat BEM classes, it supports synchronous estimated-height distribution, real-time column height measurement with async image load sync, sequential round-robin ordering, responsive column breakpoints, full-width spanning banners (`span-key`), and column-level named slots (`#left` / `#right` / `#column`).

## Component Types

### Basic Usage

Pass `list` as the data source and render each card via the default scoped slot `{ item, index, columnIndex, itemIndex, loadToken }`. In uni-app x, render text inside explicit `<text>` elements.

```html
<wd-waterfall :list="list" width-key="width" height-key="height" :column="2" :column-gap="10" :row-gap="10" @item-click="handleItemClick">
  <template #default="{ item }">
    <view class="waterfall-card">
      <image :src="String(item.image ?? '')" mode="aspectFill" class="waterfall-card__image" :style="{ height: `${item.previewHeight}px` }" />
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

### Real Column Measurement & Image Sync

In `mode="height"`, public `uni.createSelectorQuery()` calls measure active column wrappers. Enable `wait-load` and call `notifyLoad(loadToken)` on image `@load` / `@error` events to advance measurement immediately, with `max-wait` acting as a non-blocking timeout fallback.

```html
<wd-waterfall ref="waterfallRef" :list="list" mode="height" wait-load :max-wait="800">
  <template #default="{ item, loadToken }">
    <view class="waterfall-card">
      <image :src="String(item.image ?? '')" mode="widthFix" @load="waterfallRef?.notifyLoad(loadToken)" @error="waterfallRef?.notifyLoad(loadToken)" />
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

Call once per item after its content settles. With column slots, use the matching token in `loadTokens` for each item in `list`. Late or duplicate notifications are ignored.

### Sequential Order Mode

Set `mode="order"` to distribute items synchronously by round-robin within each masonry section (`sectionItemIndex % column`), restarting from column `0` after every full-width `span` item, without layout measurement.

```html
<wd-waterfall :list="list" mode="order" :column="2" :column-gap="10" :row-gap="10">
  <template #default="{ item, index }">
    <view class="waterfall-card">
      <text class="waterfall-card__title">#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

## Component Variants

### Custom Column Count & Responsive Breakpoints

`column` accepts either a positive number (default `2`) or a container-width breakpoint map such as `{ 0: 2, 520: 3, 768: 4 }`.

```html
<wd-waterfall :list="list" :column="{ 0: 2, 520: 3, 768: 4 }" height-key="height">
  <template #default="{ item }">
    <view class="waterfall-card">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

### Full-Width Span Banner (`span-key`)

Set `span-key="fullWidth"` so spanning items render across all columns via `#span`, splitting and realigning the masonry sections above and below.

```html
<wd-waterfall :list="list" span-key="fullWidth" height-key="height">
  <template #span="{ item }">
    <view class="waterfall-banner">
      <text class="waterfall-banner__title">{{ item.title }}</text>
    </view>
  </template>
  <template #default="{ item }">
    <view class="waterfall-card">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

### Column Named Slots (`use-column-slot`)

Enable `use-column-slot` to render columns through `#left` / `#right` (when `column === 2`) or `#column` (for other column counts). Because the component does not wrap individual items in column-slot mode, vertical spacing between items inside a column should be styled by your slot content (`row-gap` applies to default-slot items and section/span spacing; keep `:row-gap` aligned with card spacing in estimated-height mode for accurate column balance).

```html
<wd-waterfall :list="list" use-column-slot height-key="height" :column="2" :row-gap="10">
  <template #left="{ list: leftList }">
    <view v-for="(item, idx) in leftList" :key="String(item.id)" class="waterfall-card" :style="{ marginTop: idx > 0 ? '10px' : '0' }">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
  <template #right="{ list: rightList }">
    <view v-for="(item, idx) in rightList" :key="String(item.id)" class="waterfall-card" :style="{ marginTop: idx > 0 ? '10px' : '0' }">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

## Component States

### Dynamic Mutation & Relayout

Updates are determined by `id-key` (default `'id'`) diffing: tail appends, partial removals, and in-place updates keep existing column placement without full reflow (replacing the `list` array reference with the same ID order updates in place even if heights changed, except when an existing item's `span-key` flag toggles between spanning and non-spanning, which triggers a full re-distribution; call `relayout()` to force full re-distribution), exposing `relayout`, `clear`, `remove`, `notifyLoad`, and `getColumnHeights`.

## Attributes

| Attribute | Description | Type | Default |
| --- | --- | --- | --- |
| list | Data source array | WaterfallItem[] | `[]` |
| column | Column count (minimum `1`) or responsive width breakpoint map | number \| WaterfallColumnBreakpoints | `2` |
| column-gap | Horizontal gap between columns (numbers default to `px`) | number \| string | `8` |
| row-gap | Vertical gap between default-slot items and sections (managed by slot content when `use-column-slot` is `true`; numbers default to `px`) | number \| string | `8` |
| id-key | Unique item identifier key for incremental diffing | string | `'id'` |
| mode | Distribution mode: `auto` / `height` / `order` | WaterfallMode | `'auto'` |
| estimate-height | Custom height estimator `(item, index) => number` in `px` | WaterfallEstimateHeight | - |
| height-key | Property name for item height metadata | string | `''` |
| width-key | Property name for item width metadata (used with `height-key`) | string | `''` |
| span-key | Property name marking full-width spanning items rendered via `#span` | string | `''` |
| use-column-slot | Enable column-level named slots (`#left`/`#right` or `#column`) | boolean | `false` |
| add-time | Settle delay in milliseconds between column measurements in `height` mode | number | `40` |
| wait-load | Wait for `notifyLoad(loadToken)` before measuring the next item in `height` mode | boolean | `false` |
| max-wait | Timeout fallback in milliseconds per step when `wait-load` is enabled | number | `1500` |
| custom-column-class | Custom class for each column container | string | `''` |
| custom-item-class | Custom class for each item wrapper | string | `''` |
| custom-class | Custom class for root node | string | `''` |
| custom-style | Custom inline style for root node | string | `''` |

## Events

| Event | Description | Payload |
| --- | --- | --- |
| load-start | Emitted when distribution starts | - |
| load-end | Emitted when the current batch finishes distributing | `{ columns, total, columnCount }` |
| change | Emitted when column items change | `{ columns, total, columnCount }` |
| item-click | Emitted when an item or span banner is clicked | `{ item, index, columnIndex, itemIndex, isSpan }` |

## Slots

| Name | Description | Scope |
| --- | --- | --- |
| default | Default item content slot (when `use-column-slot` is `false`) | `{ item, index, columnIndex, itemIndex, loadToken }` |
| span | Full-width spanning item slot (used with `span-key`) | `{ item, index }` |
| left | Left column slot when `use-column-slot` is `true` and `column === 2` | `{ list, loadTokens }` |
| right | Right column slot when `use-column-slot` is `true` and `column === 2` | `{ list, loadTokens }` |
| column | Column slot when `use-column-slot` is `true` and `column !== 2` | `{ list, columnIndex, loadTokens }` |

## Methods

Access via template `ref`.

| Method | Description | Parameters | Return |
| --- | --- | --- | --- |
| relayout | Re-distribute the current `list` from scratch | - | `void` |
| clear | Clear internal columns and pending queue | - | `void` |
| remove | Remove a single item by `id-key` | `id: string \| number` | `boolean` |
| notifyLoad | Notify that the item for this token has settled | `loadToken: string` | `void` |
| getColumnHeights | Return a snapshot of active section column heights | - | `number[]` |
