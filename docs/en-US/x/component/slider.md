---
demoUrl: /x/demo/index.html#/pages/slider/index
---

# Slider

Supports single and dual sliders for selecting a value or range horizontally or vertically.

## Component Types

### Basic Usage

```html
<wd-slider v-model="value" />
```

```ts
const value = ref(30)
```

### Dual Slider

When `range` is set, the bound value is an array.

```html
<wd-slider v-model="rangeValue" range />
```

```ts
const rangeValue = ref<number[]>([20, 60])
```

## Component States

### Disabled State

```html
<wd-slider v-model="value" disabled />
```

The component also inherits the disabled state when it is inside a form.

## Component Styles

### Show Extreme Values

```html
<wd-slider v-model="value" show-extreme-value />
```

### Capsule Style

```html
<wd-slider v-model="value" theme="capsule" />
```

### Step Size and Range

```html
<wd-slider v-model="value" :step="10" />
<wd-slider v-model="value" :min="-10" :max="10" show-extreme-value />
```

### Scale Marks

An array of marks displays each value. An object can map values to custom labels.

```html
<wd-slider v-model="value" :marks="[0, 25, 50, 75, 100]" :step="25" />
<wd-slider
  v-model="value"
  :marks="{ 0: '0%', 50: '50%', 100: '100%' }"
  :step="10"
/>
```

## Layout Capabilities

### Vertical Direction

```html
<wd-slider v-model="value" vertical />
<wd-slider v-model="rangeValue" vertical range />
<wd-slider v-model="value" vertical theme="capsule" />
```

For a vertical slider, the minimum value is at the top and values increase downward.

## Events

Drag start, drag move, and drag end events all provide the current value in their payloads. `change` is emitted after dragging ends or after the track is clicked.

```html
<wd-slider
  v-model="value"
  @dragstart="handleDragStart"
  @dragmove="handleDragMove"
  @dragend="handleDragEnd"
  @change="handleChange"
/>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Number for a single slider and an array of numbers for a dual slider | `number \| number[]` | `0` |
| min | Minimum value | `number` | `0` |
| max | Maximum value | `number` | `100` |
| step | Step size. Values less than or equal to `0`, or non-finite values, fall back to `1` | `number` | `1` |
| range | Whether to use a dual slider | `boolean` | `false` |
| vertical | Whether to display vertically | `boolean` | `false` |
| theme | Slider style. Optional values are `default`, `capsule` | `SliderTheme` | `'default'` |
| disabled | Whether disabled | `boolean` | `false` |
| show-extreme-value | Whether to show the minimum and maximum values | `boolean` | `false` |
| popover-visible | Popover mode. Optional values are `always`, `normal`, `never` | `SliderPopoverVisible` | `'normal'` |
| marks | An array of scale marks or a `{ numericValue: label }` object | `number[] \| Record<number, string>` | - |
| active-color | Active track color | `string` | `''` |
| inactive-color | Inactive track color | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when `v-model` is updated | `number \| number[]` |
| dragstart | Emitted when dragging starts | `{ value }` |
| dragmove | Emitted while dragging | `{ value }` |
| dragend | Emitted when dragging ends or is cancelled | `{ value }` |
| change | Emitted after dragging ends or after the track is clicked | `number \| number[]` |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| initSlider | Measure the track size again | - |

Call `initSlider()` to measure the track again when it is initially hidden, has a size of `0`, or the layout changes.

## Slots

The component does not provide any slots.

## Platform Notes

Non-finite `min` and `max` values fall back to `0` and `100`. A non-finite or non-positive `step` falls back to `1`, and interaction remains available. Interaction is disabled only when the normalized `max` is less than `min`. The component does not write `NaN` or `Infinity` into values or event payloads. When there is limited vertical scrolling space, place the slider in a container with a stable fixed height. On Web, thumbs can also be dragged with the primary mouse button and finish cleanly on window blur or page visibility loss, while touch dragging remains unchanged.
