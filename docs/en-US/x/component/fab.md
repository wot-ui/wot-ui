---
demoUrl: /x/demo/index.html#/pages/fab/index
---

# Fab Floating Action Button

Fab provides a group of floating actions at the page edge. It supports docking positions, expansion directions, controlled state, drag-to-edge behavior, and custom triggers.

## Component Type

### Basic Usage

By default, clicking the trigger expands or collapses the action buttons in the `default` slot. Set the trigger theme with `type`.

In the current implementation, non-`block` `wd-button` defaults to `align-self: flex-start`, which overrides `.wd-fab__actions`'s `align-items: center` during both horizontal (`left` / `right`) and vertical (`top` / `bottom`) expansion and shifts action buttons off the trigger's center axis. `wd-fab` only provides outer `fab-actions-padding` (`16px` by default) and does not forcibly alter the size, circularity, or inter-item spacing of arbitrary `default` slot content. To achieve centered circular icon actions with even spacing (matching the official demo), explicitly set equal width/height, zero padding, `align-self:center`, and `margin` on each child `wd-button`:

```html
<wd-fab type="primary">
  <wd-button
    icon="heart-fill"
    type="primary"
    round
    custom-style="width:32px;height:32px;padding:0;align-self:center;margin:6px;"
    @click="handleLike"
  />
  <wd-button
    icon="star"
    type="success"
    round
    custom-style="width:32px;height:32px;padding:0;align-self:center;margin:6px;"
    @click="handleCollect"
  />
</wd-fab>
```

You can also apply single-axis margins based on expansion direction (for example `margin:0 6px;` for horizontal expansion and `margin:6px 0;` for vertical expansion). Sizing, circularity, and spacing follow caller-supplied styles without changing existing `wd-fab` / `wd-button` APIs, standalone icon-only `round` button sizing, `block` behavior, or custom non-button slot layouts. This documents an explicit-style workaround grounded in current source and the official demo; it does not claim an automatic cross-platform fix or native-device verification.

## Component Variant

### Position and Direction

`position` controls the docked position of the trigger, and `direction` controls the direction in which the action list expands.

```html
<wd-fab position="right-bottom" direction="top" type="primary">
  <wd-button icon="plus" round />
</wd-fab>
```

### Icons

Set the default trigger icons for the collapsed and expanded states with `inactive-icon` and `active-icon`.

```html
<wd-fab inactive-icon="plus" active-icon="close" />
```

## Component State

### Controlled Visibility

Control the expanded state with `v-model:active`, or use the component instance methods `open()` and `close()`.

```html
<wd-button @click="fabRef?.open()">Open menu</wd-button>
<wd-button @click="fabRef?.close()">Close menu</wd-button>
<wd-fab ref="fabRef" v-model:active="active">
  <wd-button icon="settings" round />
</wd-fab>
```

```ts
import type { FabInstance } from '@/uni_modules/wot-ui-x'

const fabRef = ref<FabInstance | null>(null)
const active = ref(false)
```

### Disabled

`disabled` disables clicks on the default trigger only. It does not restrict the public `open()` and `close()` methods or prevent dragging.

```html
<wd-fab disabled>
  <wd-button icon="settings" round />
</wd-fab>
```

### Drag to Edge

With `draggable`, the trigger can be dragged. After dragging, the component snaps to the left or right window edge based on the trigger center and adjusts the expansion direction to match the docked side.

```html
<wd-fab draggable>
  <wd-button icon="share-alt" round />
</wd-fab>
```

### Mutually Exclusive Fab Menus

A page can call `provideFabGroup()` to obtain a menu-group handle. Within the same group, expanding one Fab closes every other registered Fab.

```ts
import { provideFabGroup } from '@/uni_modules/wot-ui-x/components/wd-fab/group'

const group = provideFabGroup()

function closeAllFab() {
  group.closeAll()
}
```

## Special Style

### Custom Trigger

Use the `trigger` slot to completely customize the trigger. The slot provides the `disabled` state, and the consuming page binds the trigger click behavior.

```html
<wd-fab position="left-bottom" :expandable="false">
  <template #trigger="{ disabled }">
    <wd-button icon="share-alt" type="danger" :disabled="disabled" @click="handleShare">
      Share with friends
    </wd-button>
  </template>
</wd-fab>
```

When `expandable` is `false`, clicking the default trigger only emits `click` and does not expand the menu.

### Edge Gaps

`gap` controls the distance between the trigger and the four window edges. Omitted or non-finite edges use `16px`; negative values are clamped to `0`. An explicit `0` is honored.

```html
<wd-fab :gap="{ top: 24, bottom: 32, left: 0, right: 0 }" />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model:active | Whether the action menu is expanded | `boolean` | `false` |
| type | Trigger type. Optional values are `primary`, `success`, `info`, `warning`, and `danger` | `FabType` | `primary` |
| position | Docking position. Optional values are `left-top`, `right-top`, `left-bottom`, `right-bottom`, `left-center`, `right-center`, `top-center`, and `bottom-center` | `FabPosition` | `right-bottom` |
| direction | Expansion direction. Optional values are `top`, `right`, `bottom`, and `left` | `FabDirection` | `top` |
| disabled | Whether to disable the default trigger. Does not restrict public methods or dragging | `boolean` | `false` |
| inactive-icon | Icon in the collapsed state | `string` | `plus` |
| active-icon | Icon in the expanded state | `string` | `close` |
| z-index | Custom z-index within the same stacking context | `number` | Theme `fab-z-index` (`99` by default) |
| draggable | Whether dragging is allowed. On release, the trigger snaps to a left or right edge | `boolean` | `false` |
| gap | Distance from the four window edges. Omitted or non-finite edges use `16`; negative values are clamped to `0`. | `FabGap` | `{}` |
| expandable | Whether the default trigger can expand the menu. When `false`, clicking only emits `click` | `boolean` | `true` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

### FabGap

| Parameter | Description | Type |
| --- | --- | --- |
| top | Distance from the top | `number` |
| right | Distance from the right | `number` |
| bottom | Distance from the bottom | `number` |
| left | Distance from the left | `number` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:active | Triggered when the expanded state changes | `boolean` |
| click | Triggered when the default trigger is clicked while `expandable` is `false` | - |

## Methods

| Method Name | Description | Parameters |
| --- | --- | --- |
| open | Expand the menu and emit `update:active(true)` | - |
| close | Collapse the menu and emit `update:active(false)` | - |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Action button area | - |
| trigger | Custom trigger | `{ disabled: boolean }` |
