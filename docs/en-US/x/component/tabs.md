---
demoUrl: /x/demo/index.html#/pages/tabs/index
---

# Tabs

Tabs switches between content areas. `wd-tabs` manages the active item and indicator, while `wd-tab` contains the title and content.

## Component Type

### Basic Usage

`v-model` accepts a numeric index or a name explicitly set on a child item.

```html
<wd-tabs v-model="active" @change="handleChange">
  <wd-tab v-for="item in 4" :key="item" :title="`Tab ${item}`">
    <view class="content">Content {{ active + 1 }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const active = ref(0)
```

### Name Matching

Names use strict equality. The number `1` and the string `'1'` are different identifiers. An item without `name` uses its index in the tab bar.

```html
<wd-tabs v-model="active">
  <wd-tab
    v-for="name in tabs"
    :key="name"
    :name="name"
    :title="name"
  >
    <view class="content">Content {{ active }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const tabs = ['this', 'is', 'a', 'separate', 'example']
const active = ref('a')
```

### Numeric Names

Numeric names may be negative, zero, or nonconsecutive. When the bound value is a missing name or an invalid numeric index, the component falls back to the first child and writes the normalized value back. If that first child is disabled, the current active item remains selected and no normalized value is written back.

```html
<wd-tabs v-model="active" swipeable :map-num="3">
  <wd-tab
    v-for="name in names"
    :key="name"
    :name="name"
    :title="`Tab ${name}`"
    :disabled="name === 0"
  >
    <view class="content">Content {{ name }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const names = [-1, 0, 1, 3, 2]
const active = ref(-1)
```

### Title Badges

Pass `badge-props` to a `wd-tab` to place a badge beside its title. Use `value` for a count, `max` to cap the displayed count, or `isDot` for a dot. Increase the pending count to see the badge update.

```vue
<template>
  <wd-tabs v-model="active" line-theme="text">
    <wd-tab title="Pending" :badge-props="{ value: count, right: -8 }"><text>{{ count }} pending</text></wd-tab>
    <wd-tab title="All messages" :badge-props="{ value: 100, max: 99 }"><text>100 messages</text></wd-tab>
    <wd-tab title="Notifications" :badge-props="{ isDot: true }"><text>New notification</text></wd-tab>
  </wd-tabs>
  <wd-button text="Increase pending count" @click="count++" />
</template>

<script setup lang="ts">
import { ref } from 'vue'

const active = ref(0)
const count = ref(10)
</script>
```

## Component State

### Sticky Navigation and the Order Map

Set `sticky` to pin the tab bar while its panels are in view. In this example, the bar pins to the top of the page content. If the page has a fixed toolbar, use `offset-top` to leave space for it, in pixels. When you scroll past the end of the list, the bar leaves the viewport with its panels.

The navigation map appears when there are 11 or more tabs by default. Change the threshold with `map-num`, or set it to `0` to hide the map control. With the bar pinned, open the map and select **Archived** to activate the last panel and close the map. Selecting the disabled **Closed** item emits `disabled` and leaves the map open. Tap the backdrop to close it.

```vue
<template>
  <wd-tabs v-model="active" sticky :map-num="10" map-title="Order status">
    <wd-tab v-for="title in titles" :key="title" :title="title" :disabled="title === 'Closed'">
      <view v-for="n in 20" :key="n" class="order-row"><text>{{ title }} · Order {{ 1000 + n }}</text></view>
    </wd-tab>
  </wd-tabs>
  <text>End of order list</text>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const active = ref(0)
const titles = ['All orders', 'Unconfirmed', 'Unpaid', 'Processing', 'Shipped', 'Delivered', 'To invoice', 'Invoiced', 'Refunding', 'Closed', 'Archived']
</script>

<style>
.order-row { padding: 16px; }
</style>
```

### Disabled

Set `disabled` to prevent the user from selecting a tab. Clicking a disabled tab emits `disabled`.

```html
<wd-tabs v-model="active">
  <wd-tab v-for="item in 4" :key="item" :title="`Tab ${item}`" :disabled="item === 2">
    <view class="content">Content {{ item }}</view>
  </wd-tab>
</wd-tabs>
```

### Lazy Loading

`lazy` is enabled by default. Content is created when first selected and its instance is retained.

```html
<wd-tabs v-model="active">
  <wd-tab title="Created on demand" lazy>
    <view class="content">Content is retained after opening</view>
  </wd-tab>
  <wd-tab title="Tab">
    <view class="content">Other content</view>
  </wd-tab>
</wd-tabs>
```

## Layout

### Horizontal Tab Bar

With the default `slidable="auto"`, up to six tabs share the available width equally. Starting with the seventh tab, titles take their own width and align to the left. The bar scrolls horizontally when they overflow. Set `slidable-num` to change the threshold or use `slidable="always"` to use this layout with any number of tabs. Set `show-scrollbar` to show the normally hidden scrollbar.

Selecting a different tab by clicking a title or changing `v-model` smoothly scrolls the selected title as close to the center as the scroll limits allow. In the demo, jump to the last tab and check the ninth title, indicator, and panel. Then scroll the bar back to the start by hand. Use `scrollIntoView()` to bring the selected title back into view while keeping the same panel open.

```vue
<template>
  <wd-tabs ref="scrollTabs" v-model="active">
    <wd-tab v-for="title in titles" :key="title" :title="title">
      <text>{{ title }}</text>
    </wd-tab>
  </wd-tabs>
  <wd-button text="Jump to last tab" @click="active = titles.length - 1" />
  <wd-button text="Locate selected tab" @click="locateActiveTab" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { TabsExpose } from '@/uni_modules/wot-ui-x'

const titles = [
  'Order overview and next steps', 'Shipping address and contacts', 'Products and discounts',
  'Payments and invoices', 'Picking and packing progress', 'Shipment tracking and delivery',
  'Delivery confirmation and inspection', 'Returns and support requests', 'Order review and feedback'
]
const active = ref(0)
const scrollTabs = ref<TabsExpose | null>(null)

function locateActiveTab() {
  void scrollTabs.value?.scrollIntoView()
}
</script>
```

With `setActive(value, init?, setScroll?)`, set `init` to `true` to place the indicator immediately while the bar scrolls smoothly. Set `setScroll` to `false` to keep the bar and indicator in place for this selection. For example, switch from the first panel to the ninth, then call `scrollIntoView()` to bring its title and indicator into view.

```ts
await scrollTabs.value?.setActive(titles.length - 1, false, false)
await scrollTabs.value?.scrollIntoView()
```

## Component Styles

### Indicator Style

`line-theme` supports `normal`, `text`, `underline`, and `dot`. `line-width` and `line-height` accept numbers or strings with units. Numbers and strings without units are treated as `px`.

```html
<wd-tabs v-model="active" line-theme="text" line-width="40" line-height="4">
  <wd-tab title="First tab">First content</wd-tab>
  <wd-tab title="Second tab">Second content</wd-tab>
</wd-tabs>
```

### Title and Indicator Colors

Use `color` for the active title and `inactive-color` for inactive titles. Use `line-color` to override the active indicator color for this Tabs instance. Omit it or set it to `''` to restore the current theme, including any `tabsNavLineBg` override from `wd-config-provider`.

```html
<wd-tabs
  v-model="active"
  color="#ee0a24"
  inactive-color="#646566"
  line-color="#9333ea"
>
  <wd-tab title="First tab">First content</wd-tab>
  <wd-tab title="Second tab">Second content</wd-tab>
</wd-tabs>
```

## Special Styles

### Click Event

Clicking a different enabled tab switches the panel and emits `change`, `update:modelValue`, and `click` in that order. Clicking the active tab again emits only `click`. Clicking a disabled tab emits only `disabled`.

```html
<wd-tabs
  v-model="active"
  @change="handleChange"
  @click="handleClick"
  @disabled="handleDisabled"
>
  <wd-tab title="First tab">First content</wd-tab>
  <wd-tab title="Second tab" disabled>Second content</wd-tab>
</wd-tabs>
```

### Swipe Between Forms of Different Heights

Set `swipeable` to let a horizontal swipe of at least 50px switch to an adjacent panel. A vertical gesture, an outer boundary, or a disabled neighbor leaves the current panel selected. A successful swipe updates the model and emits `change` without emitting a title `click` event.

Enable `animated` to animate panel changes and set `duration` in milliseconds. Enter a recipient and delivery instructions, then use the two buttons in quick succession. Check that the panel height follows the selection and each field retains its value. The package list inside the long form scrolls vertically.

```vue
<template>
  <wd-button text="Open short form" @click="active = 0" />
  <wd-button text="Open long form" @click="active = 1" />
  <wd-tabs v-model="active" animated swipeable :duration="400">
    <wd-tab title="Short form"><input placeholder="Enter recipient" /></wd-tab>
    <wd-tab title="Long form">
      <input placeholder="Enter delivery instructions" />
      <scroll-view direction="vertical" style="height:168px">
        <view v-for="n in 8" :key="n" style="padding:16px"><text>Package {{ n }} · Awaiting delivery</text></view>
      </scroll-view>
    </wd-tab>
    <wd-tab title="Locked form" disabled />
  </wd-tabs>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const active = ref(0)
</script>
```

### Use in Popup

After the popup finishes its enter animation, call `updateLineStyle(false)` to measure the indicator again without animation.

```html
<wd-popup v-model="show" position="bottom" @after-enter="handlePopupShow">
  <wd-tabs ref="tabsRef" v-model="active">
    <wd-tab title="First tab">First content</wd-tab>
    <wd-tab title="Second tab">Second content</wd-tab>
  </wd-tabs>
</wd-popup>
```

```ts
const tabsRef = ref<TabsExpose | null>(null)

function handlePopupShow() {
  void tabsRef.value?.updateLineStyle(false)
}
```

## Tabs Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Active tab name. If no name matches, a number is interpreted as an index | `number \| string` | `0` |
| slidable ^(2.5.1) | Navigation layout. Accepts `auto` or `always` | `TabsSlidable` | `'auto'` |
| slidable-num ^(2.5.1) | In auto mode, use the scrolling layout when the tab count exceeds this value | `number` | `6` |
| show-scrollbar ^(2.5.1) | Show the horizontal scrollbar when scrolling the tab bar | `boolean` | `false` |
| map-num ^(2.5.1) | Show the map control when the tab count exceeds this threshold. Set to `0` to hide it | `number` | `10` |
| map-title ^(2.5.1) | Map heading. Falls back to the translation of “All” for the current locale | `string` | - |
| sticky ^(2.5.1) | Pin the bar within the bounds of the Tabs content | `boolean` | `false` |
| offset-top ^(2.5.1) | Offset above the pinned bar in px | `number` | `0` |
| swipeable ^(2.5.1) | Allow a horizontal swipe across the content to select the adjacent tab | `boolean` | `false` |
| animated ^(2.5.1) | Animate panel changes | `boolean` | `false` |
| duration ^(2.5.1) | Panel transition duration in ms | `number` | `300` |
| color | Active title color | `string` | Theme value |
| inactive-color | Inactive title color | `string` | Theme value |
| line-color ^($LOWEST_VERSION$) | Active indicator color. An empty string follows the theme | `string` | `''` |
| line-theme | Indicator style. Optional values are `normal`, `text`, `underline`, and `dot` | `TabsLineTheme` | `'normal'` |
| line-width | Indicator width. Numbers and unitless strings are treated as `px` | `number \| string` | Style default |
| line-height | Indicator height. Numbers and unitless strings are treated as `px` | `number \| string` | Style default |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Tabs Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Triggered when the active item changes | `{ index, name }` |
| update:modelValue | Triggered when the active item changes | `name: number \| string` |
| click | Triggered when an available tab is clicked | `{ index, name }` |
| disabled | Triggered when a disabled tab is clicked | `{ index, name }` |
| error | Triggered when member order cannot be established | `TabsOrderError` |

## Tabs Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| setActive | Select an enabled item using the latest order. Defaults are `false` for `init` and `true` for `setScroll` | `(value?: number \| string, init?: boolean, setScroll?: boolean)` | `Promise<void>` |
| scrollIntoView ^(2.5.1) | Bring the selected title into view, centered where possible | - | `Promise<void>` |
| updateLineStyle | Measure the indicator again | `(animation?: boolean)` | `Promise<void>` |
| refresh | Query member order again after layout restoration | - | `Promise<TabsOrderSnapshot>` |

## Tabs Slots

| Name | Description |
| --- | --- |
| default | `wd-tab` list |

## Tab Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| name | Unique tab name. Uses the index in the tab bar when omitted | `number \| string` | - |
| title | Tab title | `string` | `''` |
| disabled | Whether to prevent user selection | `boolean` | `false` |
| badge-props ^(2.5.1) | Title badge options passed to `wd-badge` | `Partial<BadgeProps>` | - |
| lazy | Create content on first selection and retain the instance afterward | `boolean` | `true` |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Tab Slots

| Name | Description |
| --- | --- |
| default | Tab content |

## Platform Notes

Give each `wd-tab` a unique `name` when adding, removing, or reordering tabs. App uses element tree order, Web uses VNode order, and WeChat and Alipay mini programs use registration order. In these two mini programs, moving existing keys keeps the original order, and remounted items are appended. If identifiers collide or the full order cannot be resolved, X emits `error` and suspends switching.

### Migrating from Classic Tabs

Pass classic sticky width and map theme settings through `wd-config-provider`’s `theme-vars`. For example, `:theme-vars="{ tabsNavStickyWidth: '100%', tabsMapArrowColor: '#3764b8', tabsMapNavBtnRadius: '8px' }"` sets the sticky header width, map arrow color, and category button radius.

In X, `setActive`, `scrollIntoView`, and `updateLineStyle` return promises. X also exposes `refresh()` to query the child order after layout is restored. Classic Tabs warns about duplicate identifiers. When migrating to X, make sure each explicit name is also distinct from the implicit indices of unnamed tabs.

[Return to the X installation guide](/en-US/x/guide/quick-use)
