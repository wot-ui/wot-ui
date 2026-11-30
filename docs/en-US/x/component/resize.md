---
demoUrl: /x/demo/index.html#/pages/resize/index
---

# Resize

Resize emits a `resize` event after its first valid measurement and when the border-box width or height changes. The callback receives the border-box width and height and the four viewport-relative edges.

## Component Type

### Basic Usage

Place the content to observe in the default slot and receive the updated size and position with `resize`.

```html
<wd-resize @resize="handleResize">
  <view :style="{ width, height, background: '#0083ff' }"></view>
</wd-resize>
```

```ts
import type { ResizeRect } from '@/uni_modules/wot-ui-x'

const width = ref('100px')
const height = ref('100px')

function handleResize(rect: ResizeRect) {
  console.log(rect.width, rect.height, rect.top, rect.left)
}
```

The component preserves its own layout space so the page layout does not suddenly collapse when the slot changes. Do not add layout styles to the `wd-resize` root that change its observation boundaries.

## Component State

### Size Changes

The first successful measurement emits `resize`. Subsequent measurements emit it only when the border-box width or height changes, including height changes caused by text wrapping. A position-only change updates the latest internal rectangle without emitting `resize`.

```html
<wd-resize @resize="handleResize">
  <view :style="{ width: expanded ? '220px' : '80px', height: expanded ? '140px' : '60px' }"></view>
</wd-resize>
```

### Page Hide and Restore

Observation stops while the page is hidden. When the page is shown again, the component restores observation and measures the current size.

### Unmount and Recreate

Removing `wd-resize` releases observation. A newly created instance measures again.

## Special Style

### Custom Styles

`custom-class` and `custom-style` apply to the root. `custom-container-class` applies to the internal measurement container.

```html
<wd-resize
  custom-class="resize-block"
  custom-style="width:100%;"
  custom-container-class="resize-container"
  @resize="handleResize"
>
  <view>Content to observe</view>
</wd-resize>
```

## Resize Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |
| custom-container-class | Style class for the internal size measurement container | `string` | `''` |

## Resize Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| resize | Triggered after the first valid measurement or when the observed border-box width or height changes. A position-only change does not trigger it | `ResizeRect` |

### ResizeRect

| Field | Description | Type |
| --- | --- | --- |
| top | Distance from the top edge to the viewport top | `number` |
| right | Distance from the right edge to the viewport left | `number` |
| bottom | Distance from the bottom edge to the viewport top | `number` |
| left | Distance from the left edge to the viewport left | `number` |
| width | Border-box width, including padding and border | `number` |
| height | Border-box height, including padding and border | `number` |

## Resize Slots

| Name | Description |
| --- | --- |
| default | Content whose size changes should be observed |
