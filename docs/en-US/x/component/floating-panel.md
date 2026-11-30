---
demoUrl: /x/demo/index.html#/pages/floating-panel/index
---

# FloatingPanel

FloatingPanel presents draggable content from the bottom of a page. It supports custom anchors, content-area dragging, safe areas, and synchronized height.

## Component Type

### Basic Usage

The default slot contains panel content. Dragging the header always adjusts the height. A draggable content area adjusts the panel below the maximum anchor, while content at the maximum anchor scrolls until its leading edge reaches the top and a downward drag can take over. Release to snap to the nearest anchor.

```html
<wd-floating-panel safe-area-inset-bottom>
  <wd-cell-group border>
    <wd-cell title="A" />
    <wd-cell title="B" />
  </wd-cell-group>
</wd-floating-panel>
```

## Component Variants

### Custom Anchors

`anchors` contains pixel heights in any order. The component filters non-finite and negative values, removes duplicates, and sorts the result into ascending order. With one anchor, the panel is fixed at that height.

```html
<wd-floating-panel
  v-model:height="height"
  :anchors="[100, 300, 500]"
  @height-change="handleHeightChange"
>
  <view class="content">Content with custom anchors</view>
</wd-floating-panel>
```

```ts
const height = ref(300)

function handleHeightChange({ height: nextHeight }: { height: number }) {
  console.log(nextHeight)
}
```

## Component State

### Header Drag Only

With `:content-draggable="false"`, the content area handles scrolling only and the header is the only way to change panel height.

```html
<wd-floating-panel :content-draggable="false">
  <view class="content">The content area cannot be dragged</view>
</wd-floating-panel>
```

### Dynamic Height Binding

`v-model:height` and `height-change` synchronize the height. If `height` is omitted or initially `0`, the component uses the first valid anchor and writes `update:height` back. After mount, an externally bound value is clamped to `0..maxHeight`, so passing `0` or a negative value collapses the panel without snapping to an anchor. The current height is restricted to `minHeight..maxHeight` only when anchors or the window height change. `height-change` is emitted only when the snapped height differs from the drag start.

```html
<wd-floating-panel v-model:height="height" :anchors="anchors">
  <view class="content">{{ height }}px</view>
</wd-floating-panel>
```

### Multiple Panels

When one page needs multiple floating panels, mount only the layer that currently needs interaction to avoid overlapping panels at the same stacking level.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model:height | Current panel height in `px`. An initial `0` uses the first valid anchor; after mount, external values are clamped to `0..maxHeight` | `number` | `0` |
| anchors | Custom anchor array in `px`. An empty array uses `[100, round(windowHeight * 0.6)]` | `number[]` | `[]` |
| safe-area-inset-bottom | Whether to add one system safe-area space at the bottom of the panel | `boolean` | `false` |
| show-scrollbar | Whether to show the content-area scrollbar | `boolean` | `true` |
| duration | Snap animation duration in `ms`. Accepts a number, a plain numeric string, `300ms`, or `0.3s`. Invalid values fall back to `300`, and `0` disables animation. | `number \| string` | `300` |
| content-draggable | Whether the content area can adjust panel height | `boolean` | `true` |
| custom-class | Panel external style class | `string` | `''` |
| custom-style | Panel custom style | `string` | `''` |

## Slots

| Name | Description |
| --- | --- |
| default | Panel content |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:height | Updates the bound value when panel height changes | `height: number` |
| height-change | Triggered when a completed drag snaps to a height different from its start height | `{ height: number }` |

## Methods

`wd-floating-panel` does not expose instance methods.
