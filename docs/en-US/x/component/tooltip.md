---
demoUrl: /x/demo/index.html#/pages/tooltip/index
---

# Tooltip

Tooltip displays short text or custom content near a target. It supports 12 placement positions, controlled visibility, a close button, and dynamic position updates.

## Component Types

### Basic Usage

The default slot is the trigger target and `content` is the tooltip text.

```html
<wd-tooltip placement="top" content="Tooltip text">
  <wd-button text="View" />
</wd-tooltip>
```

### Placement

`placement` supports `top`, `top-start`, `top-end`, `bottom`, `bottom-start`, `bottom-end`, `left`, `left-start`, `left-end`, `right`, `right-start`, and `right-end`.

```html
<wd-tooltip placement="right-start" content="Tooltip on the right">
  <wd-button text="right-start" />
</wd-tooltip>
```

### Show Close Button

```html
<wd-tooltip content="Click the close button to dismiss" show-close>
  <wd-button text="Show close button" />
</wd-tooltip>
```

## Component State

### Control Visibility

```html
<wd-tooltip v-model="show" content="Visibility is controlled externally">
  <wd-button text="Controlled target" />
</wd-tooltip>
```

### Disabled

```html
<wd-tooltip disabled content="Component clicks do not toggle visibility">
  <wd-button text="Disabled" />
</wd-tooltip>
```

`disabled` blocks toggling from the trigger and close button. A controlled `v-model` can still change visibility, and the instance methods `open()` and `close()` do not check this property.

## Content Forms

### Multi-line Text

The `content` slot can contain multiple lines or other lightweight content.

```html
<wd-tooltip placement="right">
  <wd-button text="Multi-line text" />
  <template #content>
    <view class="tooltip-lines">
      <text>First tooltip line</text>
      <text>Second tooltip line</text>
    </view>
  </template>
</wd-tooltip>
```

## Special Styles

### Dynamic Content and Position Updates

Call `updatePosition()` after slot dimensions change. In native layout environments, wait for one frame after the content update before calling it.

```ts
const tooltipRef = ref<TooltipInstance | null>(null)

function changeWidth() {
  width.value = 150
  setTimeout(() => {
    tooltipRef.value?.updatePosition()
  }, 50)
}
```

### Open and Close Events

`open` and `close` report state actions, while `change` carries the current visibility snapshot.

```html
<wd-tooltip
  content="Visibility changes"
  @open="handleOpen"
  @close="handleClose"
  @change="handleChange"
>
  <wd-button text="Bind events" />
</wd-tooltip>
```

## Tooltip Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Whether to show the tooltip | `boolean` | `false` |
| content | Tooltip text or content data | `string \| Record<string, any>[]` | - |
| placement | Popup position | `PlacementType` | `bottom` |
| offset | Position offset. Accepts a number, a two-item array, or `{ x, y }` | `PopoverOffset` | `0` |
| disabled | Whether component clicks can toggle visibility. Controlled values and instance methods are unaffected | `boolean` | `false` |
| show-close | Whether to show the close button | `boolean` | `false` |
| visible-arrow | Whether to show the arrow | `boolean` | `true` |
| custom-arrow | Arrow external style class | `string` | `''` |
| custom-pop | Popup external style class | `string` | `''` |
| custom-class | Trigger external style class | `string` | `''` |
| custom-style | Trigger custom style | `string` | `''` |

## Tooltip Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Requests a visibility change | `value: boolean` |
| menuclick | Reserved compatibility declaration. Tooltip does not currently emit this event | `{ item, index }` |
| change | Visibility state changes | `{ show: boolean }` |
| open | Triggered when the tooltip opens | - |
| close | Triggered when the tooltip closes | - |

## Tooltip Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| open | Open the tooltip | - | `void` |
| close | Close the tooltip | - | `void` |
| updatePosition | Measure content again and update positioning | - | `Promise<void>` |

## Tooltip Slots

| Name | Description |
| --- | --- |
| default | Target content that opens the tooltip |
| content | Custom tooltip content |
