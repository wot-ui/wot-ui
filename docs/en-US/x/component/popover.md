---
demoUrl: /x/demo/index.html#/pages/popover/index
---

# Popover

Popover displays text, a menu, or custom content near a target. It supports 12 placement positions, controlled visibility, and dynamic position updates.

## Component Type

### Normal Mode

The default slot is the trigger target. `content` or the `content` slot is the popup content.

```html
<wd-popover v-model="show" placement="bottom" content="This is the popup content.">
  <wd-button text="Open" />
</wd-popover>
```

```ts
const show = ref(false)
```

### Menu Mode

With `mode="menu"`, the content array renders as a menu. Clicking a menu item first requests closing the popover, then emits `menuclick`.

```html
<wd-popover
  v-model="show"
  mode="menu"
  :content="menuItems"
  @menuclick="handleMenuClick"
>
  <wd-button text="Menu" />
</wd-popover>
```

```ts
import type { PopoverMenuItem } from '@/uni_modules/wot-ui-x'

const menuItems: PopoverMenuItem[] = [
  { content: 'Mark all as read', iconClass: 'check' },
  { content: 'Clear recent conversations', iconClass: 'delete' }
]
```

## Component State

### Controlled Visibility

`v-model` controls visibility. Clicking the target requests an update to the bound value, and the page may also change it directly.

```html
<wd-popover v-model="show" content="Visibility is controlled externally">
  <wd-button text="Controlled target" />
</wd-popover>
```

### Disabled

```html
<wd-popover disabled content="Component clicks do not toggle this popover">
  <wd-button text="Disabled" />
</wd-popover>
```

`disabled` only blocks the component target and close button from toggling visibility. A controlled `v-model` can still change the state, and the instance `open()` and `close()` methods do not check this property.

## Component Variant

### Popup Position

`placement` supports `top`, `bottom`, `left`, and `right`, centered relative to the target, plus `-start` and `-end` alignments in each direction.

```html
<wd-popover v-model="show" placement="top-start" content="Above, aligned to the start">
  <wd-button text="Open" />
</wd-popover>
```

## Component Style

### Content Slot

The `content` slot can assemble text, icons, and buttons directly. It takes precedence over the `content` property.

```html
<wd-popover v-model="show">
  <template #content>
    <view class="custom-content">
      <text>Custom content</text>
      <wd-button size="small" text="Action" />
    </view>
  </template>
  <wd-button text="Open" />
</wd-popover>
```

### Show Close Button

```html
<wd-popover v-model="show" content="Can be closed manually" show-close>
  <wd-button text="Show close button" />
</wd-popover>
```

## Special Style

### Dynamic Content and Position Updates

Call the instance `updatePosition()` after slot content dimensions change. Keep the page root layout `overflow: visible`; otherwise the popup may be clipped.

```html
<wd-popover ref="popoverRef" v-model="show">
  <template #content>
    <view :style="{ width: `${width}px` }">Content</view>
  </template>
  <wd-button text="Dynamic content" />
</wd-popover>
```

```ts
const popoverRef = ref<PopoverInstance | null>(null)

function resize() {
  width.value = 250
  nextTick(() => {
    popoverRef.value?.updatePosition()
  })
}
```

### Close on Outside Click

Create a floating-layer queue on the page and call `closeOutside` from the root click handler. The popup itself stops that close operation from affecting the currently visible item.

```ts
import { useFloatingQueue } from '@/uni_modules/wot-ui-x/components/wd-popover/queue'

const { closeOutside } = useFloatingQueue()
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Whether to show the popover | `boolean` | `false` |
| content | Normal text or a menu item array | `string \| PopoverMenuItem[]` | - |
| mode | Content mode. Optional values are `normal` and `menu` | `PopoverMode` | `normal` |
| placement | Popup position | `PlacementType` | `bottom` |
| offset | Position offset. Accepts a number, a two-item array, or `{ x, y }`. For legacy compatibility, a zero second array item falls back to the first item | `PopoverOffset` | `0` |
| disabled | Whether component clicks are blocked from toggling visibility. Does not affect controlled state or instance methods | `boolean` | `false` |
| show-close | Whether to show the close button | `boolean` | `false` |
| visible-arrow | Whether to show the arrow | `boolean` | `true` |
| custom-arrow | Arrow external style class | `string` | `''` |
| custom-pop | Popup external style class | `string` | `''` |
| custom-class | Trigger external style class | `string` | `''` |
| custom-style | Trigger custom style | `string` | `''` |

### PlacementType

Optional values are `top`, `top-start`, `top-end`, `bottom`, `bottom-start`, `bottom-end`, `left`, `left-start`, `left-end`, `right`, `right-start`, and `right-end`.

### PopoverMenuItem

| Field | Description | Type |
| --- | --- | --- |
| content | Menu item text | `string` |
| iconClass | Menu item icon name | `string` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Requests a visibility change | `value: boolean` |
| menuclick | Triggered when a menu-mode option is clicked | `{ item: PopoverMenuItem, index: number }` |
| change | Visibility state changes | `{ show: boolean }` |
| open | Triggered when the popover opens | - |
| close | Triggered when the popover closes | - |

## Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| open | Open the popover | - | `void` |
| close | Close the popover | - | `void` |
| updatePosition | Measure content again and update positioning | - | `Promise<void>` |

## Slots

| Name | Description |
| --- | --- |
| default | Target content that opens the popover |
| content | Custom popup content |
